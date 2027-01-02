import { cookies } from "next/headers";
import { eq, and } from "drizzle-orm";
import { database } from "@/db";
import { schools, members, user, publications } from "@/db/schema";
import { auth } from "@/lib/auth";
import {
  activity,
  profile,
  seed,
  demoScenario,
  preventionRecord,
  type Workspace,
} from "@/lib/model";
import {
  changeOccurrence,
  conflict,
  measure,
  decide,
  undo,
  applied,
  outdatedNotice,
  noticeOutcomes,
} from "@/lib/engine";
import {
  noticeTranslationSchema,
  translationsSchema,
} from "@/lib/notice-language";
import { noticeForecast } from "@/lib/family-notice";
import { historyEntry } from "@/lib/copilot";
import { approveDay } from "@/lib/day-plan";
import { forecast } from "@/lib/forecast";
import { recordOutcome } from "@/lib/results";
import { authorize } from "@/lib/access";
import { z } from "zod";
const id = z.uuid();
const command = z.discriminatedUnion("op", [
  z.object({
    op: z.literal("copilot"),
    input: z.union([
      z.strictObject({
        date: z.iso.date(),
        question: z.string().trim().min(1).max(500),
        previous: z.array(historyEntry).max(3).optional(),
      }),
      z.strictObject({
        date: z.iso.date(),
        timetable: z.string().trim().min(1).max(16000),
      }),
      z.strictObject({
        date: z.iso.date(),
        image: z.base64().min(16).max(3500000).startsWith("/9j/"),
      }),
    ]),
  }),
  z.object({ op: z.literal("read"), refresh: z.boolean().optional() }),
  z.object({ op: z.literal("demo"), scenario: demoScenario.optional() }),
  z.object({ op: z.literal("exit") }),
  z.object({
    op: z.literal("outcome"),
    id,
    status: z.enum(["completed", "changed", "cancelled", "pending"]),
    indoorChecked: z.boolean(),
  }),
  z.object({ op: z.literal("prevention"), record: preventionRecord }),
  z.object({ op: z.literal("digest"), enabled: z.boolean() }),
  z.object({ op: z.literal("profile"), school: profile }),
  z.object({
    op: z.literal("save"),
    occurrence: z.iso.date().optional(),
    items: z.array(activity).min(1).max(200),
  }),
  z.object({
    op: z.literal("remove"),
    id,
    occurrence: z.iso.date().optional(),
  }),
  z.object({ op: z.enum(["undo", "publish", "withdraw"]), id }),
  z.object({
    op: z.literal("approveDay"),
    excludedRooms: z.array(z.string().max(300)).max(150).optional(),
    date: z.iso.date(),
    choices: z
      .array(z.object({ id, preview: z.string().max(5000) }))
      .min(1)
      .max(200),
  }),
  z.object({
    op: z.literal("decide"),
    id,
    date: z.iso.date(),
    accept: z.boolean(),
    preview: z.string().max(5000),
  }),
  z.object({
    op: z.literal("draft"),
    replacePublished: z.boolean().optional(),
    outcomes: z.record(id, z.enum(["changed", "cancelled"])).optional(),
    id,
    decisions: z.array(id).min(1).max(500),
    title: z.string().trim().min(1).max(130),
    body: z.string().trim().min(1).max(5000),
    translations: translationsSchema.optional(),
    urdu: noticeTranslationSchema.optional(),
  }),
  z.object({
    op: z.enum(["invite", "revoke"]),
    id: z.string().trim().min(1).max(150),
  }),
]);
const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(r: Request) {
  if (
    r.headers.get("origin") !==
      new URL(process.env.BETTER_AUTH_URL || r.url).origin ||
    !r.headers.get("content-type")?.startsWith("application/json")
  )
    return reply({ error: "Invalid origin" }, 403);
  try {
    const raw = await r.json();
    const c = command.parse(raw);
    const db = database(),
      jar = await cookies();
    if (c.op === "exit") {
      jar.delete("air-demo");
      return reply({});
    }
    if (c.op === "demo") {
      const key = crypto.randomUUID();
      await db.insert(schools).values({ id: key, data: seed(c.scenario) });
      jar.set("air-demo", key, {
        httpOnly: true,
        sameSite: "lax",
        maxAge: 86400,
        path: "/",
        secure: r.url.startsWith("https"),
      });
    }
    const demo = jar.get("air-demo")?.value;
    const session = demo
      ? null
      : await auth().api.getSession({ headers: r.headers });
    if (!demo && !session?.user.emailVerified)
      return reply({ error: "Sign in to continue" }, 401);
    const member = session
      ? (
          await db
            .select()
            .from(members)
            .where(eq(members.userId, session.user.id))
        )[0]
      : undefined;
    const role = demo ? "admin" : member?.role || "admin";
    authorize(role, c.op);
    let key = demo || member?.school;
    let created = false;
    if (!key) {
      if (c.op === "read")
        return reply({
          role,
          email: session?.user.email,
          account: session?.user.id,
        });
      if (c.op !== "profile" || !session)
        return reply({ error: "Create a school first" }, 400);
      const schoolId = crypto.randomUUID(),
        userId = session.user.id;
      await db.transaction(async (tx) => {
        await tx.insert(schools).values({
          id: schoolId,
          data: {
            school: c.school,
            demo: false,
            items: [],
            history: [],
            notices: [],
          },
        });
        await tx
          .insert(members)
          .values({ school: schoolId, userId, role: "admin" });
      });
      key = schoolId;
      created = true;
    }
    const [row] = await db.select().from(schools).where(eq(schools.id, key));
    if (!row || row.data.demo !== !!demo)
      return reply({ error: "School unavailable" }, 404);
    const w: Workspace = row.data;
    if (c.op === "copilot") {
      if (!process.env.GROQ_API_KEY?.trim())
        return reply(
          {
            error:
              "Ask AirBell isn’t configured yet. Contact the site administrator.",
          },
          503,
        );
      try {
        const { allowCopilot, interpret } =
          await import("@/lib/copilot-server");
        if (
          !allowCopilot(demo ? "demo:" + key : "user:" + session!.user.id) ||
          (demo && !allowCopilot("public", Date.now(), 30))
        )
          return reply(
            { error: "Please wait a minute before asking again." },
            429,
          );
        return reply(await interpret(c.input, w));
      } catch {
        return reply(
          {
            error:
              "AirBell couldn’t process this request. Try again with a shorter question or a smaller image.",
          },
          502,
        );
      }
    }
    let version = row.version;
    const digestAvailable = !!member && !!process.env.CRON_SECRET && !demo;
    if (c.op === "digest") {
      if (!member || (c.enabled && !digestAvailable))
        throw Error("Morning emails are unavailable.");
      const updated = await db
        .update(members)
        .set({ morningDigest: c.enabled })
        .where(and(eq(members.userId, member.userId), eq(members.school, key)))
        .returning();
      if (!updated.length) throw Error("Refresh your membership.");
      return reply({ morningDigest: c.enabled });
    }
    if (!created && c.op !== "read" && c.op !== "demo") {
      if (raw.version !== version)
        return reply(
          { error: "Schedule changed. Refresh before continuing." },
          409,
        );
      if (c.op === "outcome") recordOutcome(w, c);
      if (c.op === "prevention") {
        const existing = w.prevention?.find((r) => r.date === c.record.date);
        const f = await forecast(w.school, w.demo);
        const peak = measure(
          {
            date: c.record.date,
            start: w.school.open,
            end: w.school.close,
            outdoor: true,
          },
          w.school,
          f,
        ).peak;
        const reading =
          existing?.peak !== undefined
            ? { peak: existing.peak, forecastAt: existing.forecastAt }
            : peak === null
              ? {}
              : { peak, forecastAt: f.at };
        w.prevention = [
          ...(w.prevention ?? []).filter((r) => r.date !== c.record.date),
          { ...c.record, ...reading },
        ];
      }
      if (c.op === "profile") {
        for (const a of w.items) {
          const issue = conflict(a, [], c.school);
          if (issue) throw Error(a.name + " · " + issue);
        }
        w.school = c.school;
      }
      if (c.op === "save" && c.occurrence) {
        if (c.items.length !== 1) throw Error("Select a single occurrence.");
        changeOccurrence(w, c.items[0].id, c.occurrence, c.items[0]);
      } else if (c.op === "save")
        for (const item of c.items) {
          const old = w.items.find((v) => v.id === item.id);
          item.skip = old?.skip || [];
          const issue = conflict(item, w.items, w.school);
          if (issue) throw Error(item.name + " · " + issue);
          w.items = w.items.filter((v) => v.id !== item.id).concat(item);
        }
      if (c.op === "remove") {
        if (c.occurrence) changeOccurrence(w, c.id, c.occurrence);
        else w.items = w.items.filter((v) => v.id !== c.id);
      }
      if (c.op === "approveDay")
        approveDay(
          w,
          await forecast(w.school, w.demo, true),
          c.date,
          c.choices,
          c.excludedRooms,
        );
      if (c.op === "decide")
        decide(
          w,
          await forecast(w.school, w.demo, true),
          c.id,
          c.date,
          c.accept,
          c.preview,
        );
      if (c.op === "undo") undo(w, c.id);
      if (c.op === "draft") {
        const current = applied(w);
        const selected = current.filter((h) => c.decisions.includes(h.id));
        const previous = w.notices.find((n) => n.id === c.id);
        if (
          new Set(selected.map((h) => h.before.date)).size !== 1 ||
          outdatedNotice(c, current) ||
          Boolean(previous?.published) !== Boolean(c.replacePublished) ||
          (previous?.published && previous.date !== selected[0].before.date)
        )
          throw Error(
            "Check the current approvals and notice status before saving.",
          );
        w.notices = w.notices.filter((n) => n.id !== c.id);
        w.notices.unshift({
          id: c.id,
          title: c.title,
          body: c.body,
          translations: c.translations ?? (c.urdu ? { ur: c.urdu } : undefined),
          forecast: noticeForecast(selected),
          decisions: c.decisions,
          outcomes: noticeOutcomes(selected),
          published: Boolean(c.replacePublished),
          school: w.school.name,
          date: selected[0].before.date,
          demo: w.demo,
        });
      }
      const notice =
        "id" in c ? w.notices.find((n) => n.id === c.id) : undefined;
      if (c.op === "publish" || c.op === "withdraw") {
        if (!notice || notice.published === (c.op === "publish"))
          throw Error("Check notice status");
        if (c.op === "publish" && outdatedNotice(notice, applied(w)))
          throw Error("Schedule changed. Create a new draft.");
        notice.published = c.op === "publish";
      }
      const school = key;
      await db.transaction(async (tx) => {
        const updated = await tx
          .update(schools)
          .set({ data: w, version: version + 1 })
          .where(and(eq(schools.id, school), eq(schools.version, version)))
          .returning();
        if (!updated.length) throw Error("Refresh and try again");
        if (c.op === "publish" && notice)
          await tx.insert(publications).values({
            id: notice.id,
            school,
            content: { ...notice, decisions: undefined, outcomes: undefined },
          });
        if (c.op === "draft" && c.replacePublished && notice) {
          const updatedNotice = await tx
            .update(publications)
            .set({
              content: { ...notice, decisions: undefined, outcomes: undefined },
            })
            .where(
              and(
                eq(publications.id, notice.id),
                eq(publications.school, school),
              ),
            )
            .returning();
          if (!updatedNotice.length) throw Error("Public notice unavailable.");
        }
        if (c.op === "withdraw")
          await tx
            .delete(publications)
            .where(
              and(eq(publications.id, c.id), eq(publications.school, school)),
            );
        if (c.op === "invite" || c.op === "revoke") {
          if (demo) throw Error("Use a real school account");
          if (c.op === "invite") {
            const [person] = await tx
              .select()
              .from(user)
              .where(eq(user.id, c.id));
            if (!person?.emailVerified)
              throw Error(
                "Check the teacher account ID and email verification",
              );
            const [added] = await tx
              .insert(members)
              .values({ userId: person.id, school, role: "teacher" })
              .onConflictDoNothing({ target: members.userId })
              .returning();
            if (!added)
              throw Error(
                "This account already belongs to a school. Check the account ID or ask the teacher to contact their school administrator.",
              );
          } else
            await tx
              .delete(members)
              .where(
                and(
                  eq(members.school, school),
                  eq(members.role, "teacher"),
                  eq(members.userId, c.id),
                ),
              );
        }
      });
      version++;
    }
    const teachers =
      role === "admin" && !demo
        ? await db
            .select({ id: user.id, name: user.name })
            .from(members)
            .innerJoin(user, eq(user.id, members.userId))
            .where(and(eq(members.school, key), eq(members.role, "teacher")))
        : [];
    return reply({
      w: role === "teacher" ? { ...w, notices: [] } : w,
      version,
      role,
      teachers,
      morningDigest: member?.morningDigest ?? false,
      digestAvailable:
        (!!member || created) && !!process.env.CRON_SECRET && !demo,
      f: await forecast(w.school, w.demo, c.op === "read" && c.refresh),
      email: session?.user.email,
      account: session?.user.id,
    });
  } catch (e) {
    if (e instanceof z.ZodError)
      return reply(
        {
          error:
            Array.from(e.issues[0].path).map(String).join(".") +
            " " +
            e.issues[0].message,
        },
        400,
      );
    const message = e instanceof Error ? e.message : "";
    if (
      !message ||
      /query|postgres|sql|constraint|params:|database|syntax|secret/i.test(
        message,
      )
    ) {
      console.error(
        "Workspace operation failed",
        e instanceof Error && e.cause instanceof Error
          ? e.cause.message.slice(0, 90)
          : e instanceof Error
            ? e.name
            : "unknown",
      );
      return reply(
        {
          error: "Unable to save. Check database setup or existing membership.",
        },
        400,
      );
    }
    return reply({ error: message.slice(0, 170) }, 400);
  }
}
