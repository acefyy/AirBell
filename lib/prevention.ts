import { shift, type PreventionRecord } from "./model";

// Compare only matching weekdays with explicit observations in both weeks.
export function preventionSummary(records: PreventionRecord[], date: string) {
  const byDate = new Map(records.map((r) => [r.date, r]));
  const week = Array.from({ length: 7 }, (_, i) => shift(date, i - 6));
  const reports = week.map((d) => byDate.get(d));
  const checked = reports.filter(
    (r) => r && r.observation !== "unknown",
  ).length;
  const reported = reports.filter((r) => r?.observation === "reported").length;
  let matched = 0,
    previous = 0,
    current = 0;
  for (const d of week) {
    const a = byDate.get(shift(d, -7))?.observation;
    const b = byDate.get(d)?.observation;
    if (!a || !b || a === "unknown" || b === "unknown") continue;
    matched++;
    if (a === "reported") previous++;
    if (b === "reported") current++;
  }
  const open = records
    .filter(
      (r) => r.date <= date && r.observation === "reported" && !r.referred,
    )
    .map((r) => r.date)
    .sort();
  return { week, reports, checked, reported, matched, previous, current, open };
}

export function historyWeeks(records: PreventionRecord[], date: string) {
  return Array.from({ length: 4 }, (_, i) => {
    const end = shift(date, -7 * i),
      start = shift(end, -6);
    const rows = records
      .filter((r) => r.date >= start && r.date <= end)
      .sort((a, b) => b.date.localeCompare(a.date));
    const checked = rows.filter((r) => r.observation !== "unknown");
    const counted = checked.filter(
      (r) => r.observation === "none" || r.incidents !== undefined,
    );
    const paired = counted.filter((r) => r.attendance);
    const attendance = paired.reduce((n, r) => n + r.attendance!, 0);
    const actions = rows.filter(
      (r) => r.action && r.action !== "Review pending",
    );
    return {
      start,
      end,
      rows,
      checked: checked.length,
      reportedDays: checked.filter((r) => r.observation === "reported").length,
      counted: counted.length,
      paired: paired.length,
      reports: counted.length
        ? counted.reduce((n, r) => n + (r.incidents ?? 0), 0)
        : null,
      rate: attendance
        ? (100 * paired.reduce((n, r) => n + (r.incidents ?? 0), 0)) /
          attendance
        : null,
      planned: actions.length,
      done: actions.filter((r) => r.implemented).length,
    };
  });
}

// An unrecorded response and a request for further action are different tasks.
export function followUps(records: PreventionRecord[], through: string) {
  return records
    .filter(
      (r) =>
        r.date <= through &&
        ((r.observation === "reported" && !r.referred) ||
          r.review === "Further action needed"),
    )
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((r) => ({
      date: r.date,
      owner: r.owner ?? "Unassigned",
      task:
        r.observation === "reported" && !r.referred
          ? "Response pending"
          : "Further action needed",
    }));
}

export const readinessTasks = [
  ["checkedGuidance", "Checked forecast and applicable local guidance"],
  [
    "checkedReadiness",
    "Confirmed staff readiness and access to existing individual asthma action plans",
  ],
  [
    "communicated",
    "Briefed supervising staff on schedule changes and symptom response",
  ],
] as const;
