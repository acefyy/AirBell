import { day, on, type Workspace, type Forecast } from "./model";
import {
  retainedMinutes,
  freeSlots,
  decide,
  measure,
  needsReview,
  plan,
  signature,
} from "./engine";

// Reserve each selected change before looking for the next one. Working
// with just this day's occurrences keeps the underlying series untouched.
export function previewDay(
  w: Workspace,
  f: Forecast,
  date: string,
  excluded = new Set<string>(),
) {
  const events = on(w.items, date);
  const working: Workspace = {
    ...w,
    items: events.map((a) => ({ ...a, weekly: false, skip: [] })),
  };
  const queue = events
    .filter((a) => needsReview(a, w, f))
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
  const original = events
    .filter((a) => a.outdoor)
    .map((a) => measure(a, w.school, f));
  const before = original.reduce((n, m) => n + m.risk, 0);
  const after = working.items.reduce(
    (n, a) => n + (a.outdoor ? measure(a, w.school, f).risk : 0),
    0,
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
    missingMinutes: original.reduce((sum, m) => sum + m.missing, 0),
    rows,
    choices,
    before,
    after,
    incomplete: original.some((m) => m.peak === null),
  };
}

// Replay against the server forecast in preview order. Each decision has its
// own undo record, but failures leave both schedule and history untouched.
export function approveDay(
  w: Workspace,
  f: Forecast,
  date: string,
  choices: { id: string; preview: string }[],
) {
  if (
    !choices.length ||
    new Set(choices.map((c) => c.id)).size !== choices.length
  )
    throw Error("Choose distinct activities");
  const draft = { ...w, items: [...w.items], history: [...w.history] };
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
