import { and, eq, isNull, lt, or } from "drizzle-orm";
import { database } from "@/db";
import { members, schools, user } from "@/db/schema";
import { morningBrief, morningDate } from "@/lib/digest";
import { forecast } from "@/lib/forecast";
import { sendDigest } from "@/lib/mail";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret)
    return new Response(null, { status: 401 });
  const db = database();
  const recipients = await db
    .select({ member: members, email: user.email, w: schools.data })
    .from(members)
    .innerJoin(user, eq(user.id, members.userId))
    .innerJoin(schools, eq(schools.id, members.school))
    .where(and(eq(members.morningDigest, true), eq(user.emailVerified, true)));
  let delivered = 0,
    failed = 0;
  for (const { member, email, w } of recipients) {
    if (w.demo) continue;
    const date = morningDate(w.school, Date.now());
    if (!date || (member.lastDigest && member.lastDigest >= date)) continue;
    const f = await forecast(w.school, false);
    const recipient = and(
      eq(members.userId, member.userId),
      eq(members.school, member.school),
    );
    const claimed = await db
      .update(members)
      .set({ lastDigest: date })
      .where(
        and(
          recipient,
          eq(members.morningDigest, true),
          or(isNull(members.lastDigest), lt(members.lastDigest, date)),
        ),
      )
      .returning();
    if (!claimed.length) continue;
    try {
      await sendDigest(
        email,
        date,
        morningBrief(w, f, date, member.role === "admin"),
        member.school + "/" + member.userId + "/" + date,
      );
      delivered++;
    } catch {
      await db
        .update(members)
        .set({ lastDigest: member.lastDigest })
        .where(and(recipient, eq(members.lastDigest, date)));
      failed++;
    }
  }
  return Response.json({ delivered, failed }, { status: failed ? 503 : 200 });
}
