import { DateTime } from "luxon";
import { day, on, type Workspace, type Forecast } from "./model";
import {
  compareSchedules,
  retainedMinutes,
  freeSlots,
  decide,
  measure,
  needsReview,
  plan,
  signature,
} from "./engine";

// Scope temporary room exclusions to this proposal and its approval snapshot.
function availableSchool(w: Workspace, excludedRooms: string[]) {
  if (!excludedRooms.length) return w.school;
  const rooms = w.school.rooms
    .split(",")
    .filter((room) => !excludedRooms.includes(room.trim()));
  return { ...w.school, rooms: rooms.join(",") };
}

// Reserve each selected change before looking for the next one. Working
// with just this day's occurrences keeps the underlying series untouched.
export function previewDay(
  w: Workspace,
  f: Forecast,
  date: string,
  excluded = new Set<string>(),
  excludedRooms: string[] = [],
  startsAfter = "",
) {
  const events = on(w.items, date);
  const working: Workspace = {
    ...w,
    school: availableSchool(w, excludedRooms),
    items: events.map((a) => ({ ...a, weekly: false, skip: [] })),
  };
  const queue = events
    .filter((a) => a.start > startsAfter && needsReview(a, w, f))
    .sort(
      (a, b) => Number(b.priority === "High") - Number(a.priority === "High"),
    );
  const rows = queue.map((a) => {
    const p = plan(a, working, f);
    const change = p.after;
    const included = !!change && !excluded.has(a.id);
    if (included)
      working.items = working.items.map((item) =>
        item.id === a.id ? change : item,
      );
    return { a, p, included };
  });
  const choices = rows
    .filter((r) => r.included)
    .map(({ a, p }) => ({ id: a.id, preview: signature(p) }));
  const {
    totals: [before, after],
    breakdown,
    missingMinutes,
    originalMissing,
  } = compareSchedules(
    events
      .map((before, i) => ({ before, after: working.items[i] }))
      .filter(({ before }) => before.start > startsAfter),
    w.school,
    f,
  );
  const preserved = rows.reduce(
    (sum, { a, p, included }) =>
      included && p.after && p.action !== "Reduce intensity"
        ? sum + retainedMinutes(a, p.after)
        : sum,
    0,
  );
  return {
    preserved,
    missingMinutes,
    originalMissing,
    breakdown,
    rows,
    choices,
    before,
    after,
    incomplete: !breakdown,
  };
}

// Replay against the server forecast in preview order. Each decision has its
// own undo record, but failures leave both schedule and history untouched.
export function approveDay(
  w: Workspace,
  f: Forecast,
  date: string,
  choices: { id: string; preview: string }[],
  excludedRooms: string[] = [],
) {
  if (
    !choices.length ||
    new Set(choices.map((c) => c.id)).size !== choices.length
  )
    throw Error("Choose distinct activities");
  if (!w.demo) {
    const now = DateTime.now()
      .setZone(w.school.zone)
      .toFormat("yyyy-MM-dd HH:mm");
    const selected = new Set(choices.map((choice) => choice.id));
    if (
      on(w.items, date).some(
        (a) => selected.has(a.id) && date + " " + a.start <= now,
      )
    )
      throw Error(
        "An activity has already started. Refresh the schedule and review again.",
      );
  }
  const draft = {
    ...w,
    school: availableSchool(w, excludedRooms),
    items: [...w.items],
    history: [...w.history],
  };
  for (const { id, preview } of choices)
    decide(draft, f, id, date, true, preview);
  w.items = draft.items;
  w.history = draft.history;
}

export function bestWindow(
  date: string,
  duration: number,
  w: Workspace,
  f: Forecast,
) {
  const s = w.school;
  let slot: { start: string; end: string; peak: number } | undefined;
  if (!s.days.includes(day(date).weekday))
    return { reason: "School closed", slot };
  if (s.restriction) return { reason: "Local restriction", slot };
  const coverage = measure(
    { date, start: s.open, end: s.close, outdoor: true },
    s,
    f,
  );
  if (!f.hours.length || (!f.demo && Date.now() - f.at >= 3600000))
    return { reason: "No forecast", slot };
  for (const candidate of freeSlots(date, duration, w, f)) {
    if (!slot || candidate.peak < slot.peak) slot = candidate;
  }
  return {
    reason: coverage.missing ? "Forecast incomplete" : "No matching time",
    slot,
  };
}
