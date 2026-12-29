import { DateTime } from "luxon";
import {
  applied,
  measure,
  needsReview,
  outdatedNotice,
  source,
} from "./engine";
import { on, type School, type Workspace, type Forecast } from "./model";

export function morningDate(s: School, at: number) {
  const now = DateTime.fromMillis(at, { zone: s.zone });
  // For schools opening before 01:00 the delivery window can begin yesterday.
  for (const date of [now, now.plus({ days: 1 })]) {
    if (!s.days.includes(date.weekday)) continue;
    const opening = DateTime.fromISO(date.toISODate() + "T" + s.open, {
      zone: s.zone,
    });
    const remaining = opening.toMillis() - at;
    if (remaining > 0 && remaining <= 3600000) return date.toISODate();
  }
  return null;
}

export function morningBrief(
  w: Workspace,
  f: Forecast,
  date: string,
  admin: boolean,
) {
  const events = on(w.items, date);
  const pending = events.filter((a) => needsReview(a, w, f));
  const gaps = events.filter(
    (a) => a.outdoor && measure(a, w.school, f).peak === null,
  );
  const current = applied(w);
  const stale = w.notices.filter(
    (n) => n.published && outdatedNotice(n, current),
  );
  const openFollowups =
    w.prevention?.filter(
      (record) =>
        record.date <= date &&
        record.observation === "reported" &&
        !record.referred,
    ).length ?? 0;
  return [
    w.school.name + " · " + date + " · " + w.school.zone,
    events.length +
      " scheduled · " +
      pending.length +
      " to review · " +
      gaps.length +
      " with incomplete forecast",
    ...pending.map(
      (a) =>
        a.start +
        "–" +
        a.end +
        " · " +
        a.type +
        (a.extraPrecautions ? " · Extra precautions" : ""),
    ),
    ...(openFollowups
      ? [openFollowups + " school-wide observations await follow-up."]
      : []),
    ...(admin && stale.length
      ? [stale.length + " published notices need updating."]
      : []),
    source(f.demo) +
      " · Open the planner for current conditions and local restrictions.",
  ].join("\n");
}
