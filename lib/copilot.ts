import { z } from "zod";
import {
  activity,
  day,
  shift,
  empty,
  on,
  types,
  type Activity,
  type Forecast,
  type Workspace,
} from "./model";
import { conflict, measure, retainedMinutes, reviewThreshold } from "./engine";
import { previewDay } from "./day-plan";
import { planningClock } from "./week-plan";

export const intentSchema = z.object({
  kind: z.enum([
    "plan",
    "schedule",
    "location",
    "clarify",
    "help",
    "scan",
    "unsupported",
  ]),
  date: z.string(),
  unavailable: z.array(z.string()),
  hold: z.string(),
  focus: z.string(),
});
export type Intent = z.infer<typeof intentSchema>;
export const historyEntry = z.object({
  question: z.string().max(500),
  reply: z.string().max(800),
  date: z.iso.date().optional(),
  offeredDate: z.iso.date().optional(),
  result: z.enum(["schedule", "plan", "location", "empty"]).optional(),
});
export type HistoryEntry = z.infer<typeof historyEntry>;
export const scanSchema = z.object({
  rows: z.array(
    z.object({
      name: z.string(),
      date: z.string(),
      start: z.string(),
      end: z.string(),
      staff: z.string(),
      room: z.string(),
      cohort: z.string(),
      type: z.enum(types),
      outdoor: z.boolean().nullable(),
      uncertainty: z.string(),
    }),
  ),
});
export type ScanRow = z.infer<typeof scanSchema>["rows"][number];
export type Proposal = {
  date: string;
  rooms: string[];
  excluded: string[];
  startsAfter: string;
};

const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const mentions = (s: string, value: string) =>
  !!words(value) && (" " + words(s) + " ").includes(" " + words(value) + " ");
export const roomsFor = (w: Workspace) =>
  w.school.rooms
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

export function answerPlan(intent: Intent, w: Workspace, f: Forecast) {
  const { date } = intent;
  if (intent.kind === "unsupported" || !z.iso.date().safeParse(date).success)
    throw Error(
      "Ask about one day’s timetable, outdoor reviews, a room exclusion or an activity to leave unchanged. Use today, tomorrow or a date like 2026-12-28.",
    );
  const events = on(w.items, date);
  const rooms = intent.unavailable.map((name) => {
    const room = roomsFor(w).find((r) => words(r) === words(name));
    if (!room) throw Error("Use an exact room name from school settings.");
    return room;
  });
  const findActivity = (query: string) => {
    if (!query) return;
    const exact = events.filter((a) => words(a.name) === words(query));
    const matching = exact.length
      ? exact
      : events.filter(
          (a) => mentions(a.name, query) || mentions(a.type, query),
        );
    if (matching.length !== 1)
      throw Error("Use a unique activity name from this day’s timetable.");
    return matching[0];
  };
  const hold = findActivity(intent.hold),
    focus = findActivity(intent.focus);
  const excluded = hold ? [hold.id] : [];
  const now = planningClock(w);
  const startsAfter =
    date < now.date ? "23:59" : date === now.date ? now.time : "";
  const p = previewDay(w, f, date, new Set(excluded), rooms, startsAfter);
  const schedule = intent.kind === "schedule" || intent.kind === "location";
  const list = focus ? [focus] : schedule ? events : p.rows.map((r) => r.a);
  const lines = list.map((a) => {
    const row = p.rows.find((r) => r.a.id === a.id);
    const peak = measure(a, w.school, f).peak;
    const info = !a.outdoor
      ? schedule
        ? ""
        : "Indoor activity"
      : peak === null
        ? "Forecast unknown"
        : "Peak " +
          peak +
          " US AQI · Review level " +
          reviewThreshold(a, w.school);
    const change = !schedule && row?.included ? row.p.after : undefined;
    const detail =
      intent.kind === "location"
        ? a.room ||
          (a.outdoor
            ? "Outdoors · No specific location listed"
            : "Indoors · No room listed")
        : !row || schedule
          ? info
          : !change
            ? hold?.id === a.id
              ? "Left unchanged"
              : "Needs a decision"
            : !change.outdoor
              ? "Move to " + (change.room || "an indoor space")
              : row.p.action === "Reschedule"
                ? "Move to " + change.start + "–" + change.end
                : row.p.action;
    return {
      id: a.id,
      name: a.name,
      when: a.start + "–" + a.end,
      place:
        intent.kind === "schedule"
          ? a.room || (a.outdoor ? "Outdoors" : "Indoors")
          : "",
      detail,
      reason:
        intent.kind === "schedule" && a.outdoor
          ? "Outdoor activity · " + a.intensity + " intensity"
          : !schedule && row
            ? row.p.reason
            : undefined,
    };
  });
  const count = p.rows.length - p.choices.length;
  const title = !events.length
    ? "Nothing scheduled."
    : intent.kind === "location"
      ? "Activity locations"
      : schedule
        ? list.length + (list.length === 1 ? " activity" : " activities")
        : !p.rows.length
          ? "No upcoming activities awaiting review."
          : p.choices.length +
            (p.choices.length === 1
              ? " proposed change"
              : " proposed changes") +
            (count ? " · " + count + " still to review" : "");
  const retained = p.rows.reduce(
    (sum, r) =>
      sum +
      (r.included && r.p.after?.outdoor && r.p.action === "Reschedule"
        ? retainedMinutes(r.a, r.p.after)
        : 0),
    0,
  );
  const outdoor = list.filter((a) => a.outdoor);
  const hasForecast = outdoor.some(
    (a) => measure(a, w.school, f).peak !== null,
  );
  const unknownDay =
    intent.kind === "schedule" && outdoor.length > 0 && !hasForecast;
  const impact = unknownDay
    ? "No forecast is available for the outdoor activities."
    : schedule || !events.length || startsAfter === "23:59"
      ? ""
      : p.incomplete
        ? "Forecast incomplete. No reduction estimate."
        : p.before +
          " → " +
          p.after +
          " outdoor minutes at or above the review level" +
          (startsAfter ? " after " + startsAfter : "") +
          "." +
          (retained
            ? " " + retained + " outdoor minutes move to lower forecast levels."
            : "");
  return {
    date,
    title,
    hasForecast,
    impact,
    lines: unknownDay ? lines.map((line) => ({ ...line, detail: "" })) : lines,
    rooms,
    hold: hold?.name,
    proposal:
      !schedule && p.rows.length
        ? { date, rooms, excluded, startsAfter }
        : undefined,
  };
}

type LocationGroup = { place: string; names: string[]; note: string };
export type ConversationTurn = {
  question: string;
  reply: string;
  intent?: Intent;
  answer?: ReturnType<typeof answerPlan>;
  locations?: LocationGroup[];
  offer?: Intent;
  error?: boolean;
  adjustment?: boolean;
};

// Send context without serializing workspace rows, names, rooms or forecasts.
export function conversationHistory(turns: ConversationTurn[]): HistoryEntry[] {
  return turns
    .filter((t) => !t.error)
    .slice(-3)
    .map((t) => ({
      question: t.adjustment ? "I adjusted room availability." : t.question,
      reply:
        t.intent?.kind === "location"
          ? "I showed the recorded locations."
          : t.reply.slice(0, 800),
      date: t.intent?.date,
      offeredDate: t.offer?.date,
      result:
        t.intent?.kind === "location"
          ? "location"
          : t.answer
            ? t.intent?.kind === "schedule"
              ? "schedule"
              : "plan"
            : t.intent
              ? "empty"
              : undefined,
    }));
}

const formatDate = (date: string) => day(date).toFormat("cccc, d LLL yyyy");
function nextSchedule(w: Workspace, date: string) {
  for (let i = 1; i <= 14; i++) {
    const next = shift(date, i);
    if (on(w.items, next).length) return next;
  }
}

export function respond(
  question: string,
  intent: Intent,
  reply: string,
  prior: ConversationTurn | undefined,
  w: Workspace,
  f: Forecast,
): ConversationTurn {
  const q = words(question);
  const yes =
    /^(yes|yes please|yeah|yep|sure|ok|okay|please do|go ahead|show me|do it)$/.test(
      q,
    );
  const no = /^(no|no thanks|no thank you|nope|never mind|cancel)$/.test(q);
  const where =
    /^(where|where exactly|where is it|where are they|which room|what location)$/.test(
      q,
    );
  const followUp = prior?.offer;
  const targetDate = prior?.intent?.date;
  const namesDay =
    /\b(today|tomorrow|yesterday|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next|last|\d+)\b/.test(
      q,
    );
  if (no && followUp)
    return { question, reply: "Okay. Which day would you like to check?" };
  if (yes && followUp) {
    intent = followUp;
    reply = "";
  } else if (yes && !prior?.reply.trim().endsWith("?")) {
    return {
      question,
      reply: "Which date or activity would you like me to check?",
    };
  } else if (where) {
    if ((!prior?.answer && !prior?.locations) || !targetDate)
      return {
        question,
        reply: followUp
          ? "Open Timetable in the sidebar and select " +
            formatDate(followUp.date) +
            ", or I can show that day here."
          : "You can find activities under Timetable. To check a room, tell me the activity and day.",
        offer: followUp,
      };
    intent = {
      kind: "location",
      date: targetDate,
      focus: prior.intent?.focus ?? "",
      hold: "",
      unavailable: [],
    };
    reply = "";
  } else if (
    followUp &&
    !namesDay &&
    !intent.focus &&
    (intent.kind === "schedule" || intent.kind === "clarify")
  ) {
    return {
      question,
      reply:
        "The next timetable I found is for " +
        formatDate(followUp.date) +
        ". Show it?",
      offer: followUp,
    };
  } else if (
    intent.kind === "clarify" ||
    (/[?؟]$/.test(reply.trim()) && intent.kind === "schedule")
  ) {
    const offer =
      z.iso.date().safeParse(intent.date).success &&
      (intent.kind === "schedule" || reply.includes(intent.date))
        ? { ...intent, kind: "schedule" as const }
        : undefined;
    return {
      question,
      reply: reply || "Which day would you like to check?",
      offer,
    };
  } else if (intent.kind === "help" || intent.kind === "unsupported") {
    return {
      question,
      reply:
        intent.kind === "help" && reply
          ? reply
          : "I can help you check a timetable, review outdoor activities or try a change. What would you like to do?",
    };
  }
  if (!z.iso.date().safeParse(intent.date).success)
    return { question, reply: "Which day would you like to check?" };
  if (!on(w.items, intent.date).length) {
    const date = intent.date;
    const next = nextSchedule(w, date);
    const reason = w.school.days.includes(day(date).weekday)
      ? "There are no activities on the timetable for " + formatDate(date) + "."
      : formatDate(date) + " is outside your school’s teaching week.";
    const offer: Intent | undefined = next
      ? { kind: "schedule", date: next, focus: "", hold: "", unavailable: [] }
      : undefined;
    return {
      question,
      intent,
      offer,
      reply:
        reason +
        (next
          ? " Would you like to see " + formatDate(next) + " instead?"
          : " You can add activities in Timetable or attach a timetable here."),
    };
  }
  if (intent.kind === "location" && !intent.focus) {
    const places = new Map<string, LocationGroup>();
    for (const a of on(w.items, intent.date)) {
      const key = a.room ? "room:" + a.room : a.outdoor ? "outside" : "inside";
      const group: LocationGroup = places.get(key) ?? {
        place: a.room || (a.outdoor ? "Outdoors" : "Indoors"),
        note: a.room
          ? ""
          : a.outdoor
            ? "No specific location listed"
            : "No room listed",
        names: [],
      };
      group.names.push(a.name);
      places.set(key, group);
    }
    return {
      question,
      intent,
      reply: where && targetDate === intent.date ? "" : formatDate(intent.date),
      locations: [...places.values()],
    };
  }
  const answer = answerPlan(intent, w, f);
  return {
    question,
    intent,
    answer,
    reply: "",
  };
}

export function draftRow(row: ScanRow): { item: Activity; warning: string } {
  const { uncertainty, outdoor, ...fields } = row;
  return {
    item: { ...empty(row.date), ...fields, outdoor: outdoor ?? true },
    warning: [
      uncertainty,
      outdoor === null ? "Assumed outdoors. Verify location." : "",
    ]
      .filter(Boolean)
      .join(" "),
  };
}
export function validateDraft(items: Activity[], w: Workspace) {
  const valid: Activity[] = [];
  const issues = items.map((item) => {
    const parsed = activity.safeParse(item);
    if (!parsed.success)
      return parsed.error.issues
        .map((i) => [i.path.join("."), i.message].join(" "))
        .join(", ");
    const issue = conflict(parsed.data, [...w.items, ...valid], w.school);
    if (!issue) valid.push(parsed.data);
    return issue;
  });
  return { issues, valid };
}
