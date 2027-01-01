import { DateTime } from "luxon";
import { applied } from "./engine";
import { previewDay } from "./day-plan";
import { day, on, shift, today, type Workspace, type Forecast } from "./model";

export function planningClock(w: Workspace, now = Date.now()) {
  if (w.demo) return { date: today(w.school, true), time: "" };
  const local = DateTime.fromMillis(now, { zone: w.school.zone });
  return { date: local.toISODate()!, time: local.toFormat("HH:mm") };
}

// Keep lessons that have started on the calendar as conflicts. Only upcoming
// outdoor sessions contribute to the weekly comparison or new proposals.
export function previewWeek(
  w: Workspace,
  f: Forecast,
  anchor: string,
  now = Date.now(),
  excludedRooms: Record<string, string[]> = {},
) {
  const monday = day(anchor).startOf("week").toISODate()!;
  const local = planningClock(w, now);
  const approvals = applied(w);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = shift(monday, i);
    const past = date < local.date;
    const startsAfter = past ? "23:59" : date === local.date ? local.time : "";
    const events = on(w.items, date);
    const outdoor = events.filter((a) => a.outdoor && a.start > startsAfter);
    const approved = approvals.filter((h) => h.before.date === date).length;
    const teaching = w.school.days.includes(day(date).weekday);
    const plan =
      teaching && outdoor.length
        ? previewDay(w, f, date, new Set(), excludedRooms[date], startsAfter)
        : null;
    const unknown = plan?.originalMissing ?? 0;
    const covered = !!plan && !plan.incomplete;
    return {
      date,
      startsAfter,
      past,
      teaching,
      approved,
      covered,
      unknown,
      scheduled: events.length,
      outdoor: outdoor.length,
      pending: plan?.rows.length ?? 0,
      changes: plan?.choices.length ?? 0,
      before: covered ? plan.before : null,
      after: covered ? plan.after : null,
    };
  });
  const covered = days.filter((d) => d.covered);
  return {
    days,
    monday,
    covered: covered.length,
    active: days.filter((d) => d.teaching && d.outdoor).length,
    before: covered.reduce((n, d) => n + d.before!, 0),
    after: covered.reduce((n, d) => n + d.after!, 0),
    changes: days.reduce((n, d) => n + d.changes, 0),
    approved: days.reduce((n, d) => n + d.approved, 0),
  };
}
