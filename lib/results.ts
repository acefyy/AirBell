import { DateTime } from "luxon";
import { day, on, type Workspace, type Forecast, type Decision } from "./model";
import { applied, compareSchedules, retainedMinutes, measure } from "./engine";

export function recordOutcome(
  w: Workspace,
  input: {
    id: string;
    status: NonNullable<Decision["outcome"]>["status"] | "pending";
    indoorChecked: boolean;
  },
  now = Date.now(),
) {
  const h = w.history.find((x) => x.id === input.id);
  if (!h?.after || !applied(w).some((x) => x.id === input.id))
    throw Error("Select a current approved change.");
  if (input.status === "pending") {
    delete h.outcome;
    return;
  }
  const end = DateTime.fromISO(h.after.date + "T" + h.after.end, {
    zone: h.policy.zone,
  });
  if (!w.demo && (!end.isValid || end.toMillis() > now))
    throw Error("Record results after the scheduled end.");
  const indoors = !h.after.outdoor && input.status === "completed";
  if (indoors && !input.indoorChecked)
    throw Error("Confirm the indoor conditions check first.");
  h.outcome = { status: input.status, indoorChecked: indoors, at: now };
}

// Each day uses a single model run for both timetables. Only historical
// comparisons may reuse a saved decision snapshot past its freshness window.
export function periodResults(
  w: Workspace,
  f: Forecast,
  date: string,
  period: "week" | "month",
) {
  const start = day(date).startOf(period);
  const count = period === "week" ? 7 : start.daysInMonth!;
  const active = applied(w);
  const rows = [];
  for (let i = 0; i < count; i++) {
    const d = start.plus({ days: i }).toISODate()!;
    const items = on(w.items, d);
    const changes = active.filter((h) => h.before.date === d);
    const pairs = items
      .map((after) => ({
        after,
        before: changes.find((h) => h.after?.id === after.id)?.before ?? after,
      }))
      .filter((x) => x.before.outdoor);
    if (!pairs.length) continue;
    const saved = changes[0];
    const data = saved ? { ...saved.snapshot, demo: true } : f;
    const school = saved?.policy ?? w.school;
    const result = compareSchedules(pairs, school, data);
    const retained = changes.reduce(
      (sum, h) =>
        sum +
        (h.action === "Reduce intensity"
          ? 0
          : retainedMinutes(h.before, h.after!)),
      0,
    );
    const unresolved = pairs.filter(({ after }) => {
      const m = measure(after, school, data);
      return m.risk > 0 || m.missing > 0;
    }).length;
    rows.push({
      date: d,
      sessions: pairs.length,
      source: saved ? "Approval" : f.demo ? "Example" : "Forecast",
      changes,
      retained,
      unresolved,
      ...result,
    });
  }
  const covered = rows.filter((r) => r.breakdown);
  const all = rows.flatMap((r) => r.changes);
  return {
    rows,
    covered: covered.length,
    ...outcomes(all),
    before: covered.reduce((n, r) => n + r.totals[0], 0),
    after: covered.reduce((n, r) => n + r.totals[1], 0),
    unresolved: rows.reduce((n, r) => n + r.unresolved, 0),
    retained: rows.reduce((n, r) => n + r.retained, 0),
    weighted:
      covered.length &&
      covered.every((r) => r.breakdown?.participantMinutes != null)
        ? covered.reduce((n, r) => n + r.breakdown!.participantMinutes!, 0)
        : null,
  };
}

function outcomes(changes: Decision[]) {
  return {
    approved: changes.length,
    completed: changes.filter((h) => h.outcome?.status === "completed").length,
    cancelled: changes.filter((h) => h.outcome?.status === "cancelled").length,
    changed: changes.filter((h) => h.outcome?.status === "changed").length,
    pending: changes.filter((h) => !h.outcome).length,
  };
}

export function impactCsv(result: ReturnType<typeof periodResults>) {
  return [
    "date,original_outdoor_sessions,fully_covered,original_flagged_min,planned_flagged_min,approved,ran_as_planned,changed,cancelled,unconfirmed,staff_review_min,barrier,forecast_source",
    ...result.rows.map((row) => {
      const counts = outcomes(row.changes);
      return [
        row.date,
        row.sessions,
        !!row.breakdown,
        row.breakdown ? row.totals[0] : "",
        row.breakdown ? row.totals[1] : "",
        counts.approved,
        counts.completed,
        counts.changed,
        counts.cancelled,
        counts.pending,
        "",
        "",
        row.source,
      ].join(",");
    }),
  ].join("\r\n");
}
