import { z } from "zod";
import {
  activity,
  empty,
  on,
  shift,
  today,
  types,
  type Activity,
  type Forecast,
  type Workspace,
} from "./model";
import {
  conflict,
  measure,
  retainedMinutes,
  reviewThreshold,
  summary,
} from "./engine";
import { previewDay } from "./day-plan";
import { planningClock } from "./week-plan";

export const intentSchema = z.object({
  kind: z.enum(["plan", "schedule", "help", "scan", "unsupported"]),
  date: z.string(),
  unavailable: z.array(z.string()),
  hold: z.string(),
  focus: z.string(),
});
export type Intent = z.infer<typeof intentSchema>;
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

export function localIntent(
  question: string,
  selected: string,
  w: Workspace,
): Intent {
  const q = question
    .toLowerCase()
    .replace(/\b(can['’]t|cannot|must not|don['’]t) cancel\b/g, "retain");
  const now = today(w.school, w.demo);
  const date =
    q.match(/\b\d{4}-\d\d-\d\d\b/)?.[0] ??
    (mentions(q, "tomorrow")
      ? shift(now, 1)
      : mentions(q, "today")
        ? now
        : selected);
  const unsupported = (): Intent => ({
    kind: "unsupported",
    date,
    unavailable: [],
    hold: "",
    focus: "",
  });
  if (
    !z.iso.date().safeParse(date).success ||
    /\b(health|medical|sick|safe|asthma|cancel|delete|approve|next week|yesterday|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/.test(
      q,
    )
  )
    return unsupported();
  const rooms = roomsFor(w);
  const noRoom =
    /\b(without|unavailable|not available|isn.t available|closed|blocked|exclude|busy|no|occupied|can.t use)\b/.test(
      q,
    );
  const unavailable = noRoom
    ? rooms.filter(
        (room) =>
          mentions(q, room) ||
          (mentions(room, "hall") &&
            mentions(q, "hall") &&
            rooms.filter((r) => mentions(r, "hall")).length === 1),
      )
    : [];
  const events = on(w.items, date);
  const exact = events.filter((a) => mentions(q, a.name));
  const matches = exact.length
    ? exact
    : events.filter(
        (a) =>
          mentions(q, a.name) ||
          mentions(q, a.type) ||
          (mentions(a.name, "PE") && mentions(q, "PE")),
      );
  const hold =
    (!unavailable.length && mentions(q, "exclude")) ||
    /\b(skip|leave out|don.t move|keep .+ (fixed|unchanged|in place))\b/.test(
      q,
    );
  if (
    (hold && matches.length !== 1) ||
    (noRoom && !unavailable.length && !hold) ||
    (!matches.length &&
      !unavailable.length &&
      !/\b(plan|review|changes?|outdoor|schedule|timetable|aqi|forecast|activities|tomorrow|today|minutes|recess|pe)\b/.test(
        q,
      ))
  )
    return unsupported();
  return {
    kind:
      /\b(schedule|timetable|scheduled|forecast|aqi)\b/.test(q) &&
      !noRoom &&
      !hold
        ? "schedule"
        : "plan",
    date,
    unavailable,
    hold: hold ? matches[0].name : "",
    focus: !hold && matches.length === 1 ? matches[0].name : "",
  };
}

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
  const schedule = intent.kind === "schedule";
  const list = focus ? [focus] : schedule ? events : p.rows.map((r) => r.a);
  const lines = list.map((a) => {
    const row = p.rows.find((r) => r.a.id === a.id);
    const peak = measure(a, w.school, f).peak;
    const info = !a.outdoor
      ? "Indoor activity"
      : peak === null
        ? "Forecast unknown"
        : "Peak " +
          peak +
          " US AQI · Review level " +
          reviewThreshold(a, w.school);
    const change =
      row?.included && row.p.after
        ? row.p.action + " · " + summary(row.p.after)
        : "Unchanged";
    return {
      id: a.id,
      name: a.name,
      when: summary(a),
      detail: !schedule && row ? change + " · " + row.p.reason : info,
    };
  });
  const count = p.rows.length - p.choices.length;
  const title = !events.length
    ? "Nothing scheduled."
    : schedule
      ? list.length + " scheduled"
      : !p.rows.length
        ? "No upcoming activities awaiting review."
        : p.choices.length +
          " proposed changes · " +
          count +
          " still to review";
  const retained = p.rows.reduce(
    (sum, r) =>
      sum +
      (r.included && r.p.after?.outdoor && r.p.action === "Reschedule"
        ? retainedMinutes(r.a, r.p.after)
        : 0),
    0,
  );
  const impact =
    schedule || !events.length || startsAfter === "23:59"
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
    impact,
    lines,
    rooms,
    hold: hold?.name,
    proposal:
      !schedule && p.rows.length
        ? { date, rooms, excluded, startsAfter }
        : undefined,
  };
}

export function parseLines(text: string, date: string): ScanRow[] {
  return text.split(/\r?\n/).flatMap((line) => {
    const match = line.match(
      /\b(\d{1,2})[:.](\d{2})\s*([ap]m)?\s*(?:[-–—|]|to|\s)\s*(\d{1,2})[:.](\d{2})\s*([ap]m)?\b/i,
    );
    if (!match) return [];
    function time(hour: string, minute: string, suffix?: string) {
      const h = suffix
        ? (Number(hour) % 12) + (suffix.toLowerCase() === "pm" ? 12 : 0)
        : Number(hour);
      return String(h).padStart(2, "0") + ":" + minute;
    }
    const printed = line.match(/\b\d{4}-\d\d-\d\d\b/)?.[0];
    const [name, cohort = "", staff = "", room = ""] = line
      .replace(match[0], " ")
      .replace(printed ?? "", "")
      .replace(/\b(?:outdoors?|indoors?)\b/gi, "")
      .replace(/^[\s|:–-]+/, "")
      .split("|")
      .map((s) => s.trim());
    const type =
      types.find((t) => mentions(name, t)) ??
      (mentions(name, "PE") ? "Physical education" : "Event");
    return [
      {
        name,
        cohort,
        staff,
        room,
        type,
        date: printed ?? date,
        start: time(match[1], match[2], match[3]),
        end: time(match[4], match[5], match[6]),
        outdoor: /\boutdoors?\b/i.test(line)
          ? true
          : /\bindoors?\b/i.test(line)
            ? false
            : null,
        uncertainty: printed ? "" : "Check the selected date.",
      },
    ];
  });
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
