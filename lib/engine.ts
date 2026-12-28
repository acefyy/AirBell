import { DateTime } from "luxon";
import {
  day,
  minutes,
  clock,
  on,
  type Activity,
  type Notice,
  type Forecast,
  type School,
  type Workspace,
} from "./model";
export const category = (q: number | null) =>
  q === null
    ? "Unknown"
    : q <= 50
      ? "Good"
      : q <= 100
        ? "Moderate"
        : q <= 150
          ? "Unhealthy for sensitive groups"
          : q <= 200
            ? "Unhealthy"
            : q <= 300
              ? "Very unhealthy"
              : "Hazardous";
export const source = (demo: boolean) =>
  demo ? "Fictional forecast" : "Open-Meteo / CAMS";
export const summary = (a: Activity) =>
  a.start +
  "–" +
  a.end +
  " · " +
  (a.outdoor ? "Outside · " + a.intensity : "Inside") +
  (a.room ? " · " + a.room : "");
function calendarIssue(a: Pick<Activity, "date" | "start" | "end">, s: School) {
  if (
    !s.days.includes(day(a.date).weekday) ||
    a.start < s.open ||
    a.end > s.close
  )
    return "Outside teaching days or hours";
  for (const t of [a.start, a.end]) {
    const d = DateTime.fromISO(a.date + "T" + t, { zone: s.zone });
    if (
      !d.isValid ||
      d.toFormat("HH:mm") !== t ||
      d.getPossibleOffsets().length > 1
    )
      return "Invalid or ambiguous local time";
  }
  return "";
}
export function conflict(a: Activity, items: Activity[], s: School) {
  const issue = calendarIssue(a, s);
  if (issue) return issue;
  const match = (x: string, y: string) =>
    x.trim().toLowerCase() === y.trim().toLowerCase();
  for (const b of items) {
    if (
      a.id === b.id ||
      a.start >= b.end ||
      a.end <= b.start ||
      day(a.date).weekday !== day(b.date).weekday
    )
      continue;
    if (
      (a.weekly && b.weekly) ||
      (on([b], a.date).length && !a.skip.includes(a.date)) ||
      (on([a], b.date).length && !b.skip.includes(b.date))
    ) {
      if (
        match(a.name, b.name) ||
        (a.staff && match(a.staff, b.staff)) ||
        (a.room && match(a.room, b.room))
      )
        return "Conflicts with " + b.name;
    }
  }
  return "";
}
export function measure(
  a: Pick<Activity, "date" | "start" | "end" | "outdoor">,
  s: School,
  f: Forecast,
) {
  const stamp = (time: string) =>
    DateTime.fromISO(a.date + "T" + time, { zone: s.zone }).toMillis();
  const start = stamp(a.start),
    end = stamp(a.end);
  let missing = (end - start) / 60000,
    risk = 0,
    max = 0;
  if (f.demo || Date.now() - f.at < 3600000)
    for (const h of f.hours) {
      const overlap =
        (Math.min(h.t + 3600000, end) - Math.max(start, h.t)) / 60000;
      if (overlap <= 0 || h.aqi === null) continue;
      missing -= overlap;
      max = Math.max(max, h.aqi);
      if (a.outdoor && h.aqi >= s.limit) risk += overlap;
    }
  return {
    risk,
    peak: missing !== 0 || end <= start ? null : max,
    missing: a.outdoor ? missing : 0,
  };
}
// The day planner and the new activity picker use the same coverage and
// calendar rules. Existing lessons prefer the smallest change of time.
export function* freeSlots(
  date: string,
  duration: number,
  w: Workspace,
  f: Forecast,
  moving?: Activity,
) {
  const s = w.school;
  if (
    duration <= 0 ||
    !f.hours.length ||
    s.restriction ||
    !s.days.includes(day(date).weekday)
  )
    return;
  const busy = on(w.items, date).filter((a) => a.id !== moving?.id);
  const starts: number[] = [];
  for (let t = minutes(s.open); t + duration <= minutes(s.close); t += 5)
    starts.push(t);
  if (moving) {
    const distance = (t: number) => Math.abs(t - minutes(moving.start));
    starts.sort((a, b) => distance(a) - distance(b));
  }
  const now = Date.now();
  for (const t of starts) {
    const start = clock(t),
      end = clock(t + duration);
    if (busy.some((x) => x.start < end && x.end > start)) continue;
    if (
      !f.demo &&
      DateTime.fromISO(date + "T" + start, { zone: s.zone }).toMillis() <= now
    )
      continue;
    const slot = { date, start, end, outdoor: true };
    const peak = measure(slot, s, f).peak;
    if (peak !== null && peak < s.limit && !calendarIssue(slot, s))
      yield { start, end, peak };
  }
}

export function plan(a: Activity, w: Workspace, f: Forecast) {
  const s = w.school;
  const { peak, risk, missing } = measure(a, s, f);
  const result = (action: string, reason: string, after?: Activity) => ({
    action,
    reason,
    after,
    peak,
    risk,
    missing,
  });
  if (!a.outdoor) return result("Keep", "Indoor activity");
  if (s.restriction)
    return result("Review", "Local restriction · " + s.restriction);
  if (peak === null)
    return result(
      "Review",
      "Incomplete or stale forecast. Check local guidance before proceeding.",
    );
  if (!risk) return result("Keep", "Below school review threshold");
  const why = risk + " min at or above " + s.limit + " US AQI. ";
  const base = { ...a, weekly: false, skip: [] };
  if (
    a.alternative &&
    s.rooms
      .split(",")
      .map((x) => x.trim())
      .includes(a.alternative)
  ) {
    const inside = { ...base, outdoor: false, room: a.alternative };
    if (!conflict(inside, w.items, s))
      return result(
        "Move indoors",
        why + "Room available. Verify indoor air and suitability.",
        inside,
      );
  }
  if (a.flexible) {
    const duration = minutes(a.end) - minutes(a.start);
    for (const { start, end, peak: next } of freeSlots(
      a.date,
      duration,
      w,
      f,
      base,
    )) {
      return result(
        "Reschedule",
        why + "Nearest free interval with full coverage, peak " + next + ".",
        { ...base, start, end },
      );
    }
  }
  if (peak <= 150 && a.intensity !== "Light")
    return result(
      "Reduce intensity",
      why + "Use light activity with more breaks.",
      { ...base, intensity: "Light" },
    );
  return result(
    "Review",
    why + "No suitable alternative. Consider postponement.",
  );
}
export function needsReview(a: Activity, w: Workspace, f: Forecast) {
  if (!a.outdoor) return false;
  const m = measure(a, w.school, f);
  if (!m.risk && m.peak !== null && !w.school.restriction) return false;
  return !w.history.some((h) => {
    if (h.status === "Undone" || h.before.date !== a.date) return false;
    const baseline = h.after || h.before;
    if (
      baseline.id !== a.id ||
      baseline.start !== a.start ||
      baseline.end !== a.end ||
      baseline.intensity !== a.intensity ||
      baseline.name !== a.name
    )
      return false;
    if (
      h.policy?.restriction !== w.school.restriction ||
      h.policy?.limit !== w.school.limit ||
      h.policy?.zone !== w.school.zone
    )
      return false;
    return f.at === h.snapshot.at && f.hours.length === h.snapshot.hours.length;
  });
}
export function applied(w: Workspace) {
  return w.history.filter(
    (h) =>
      h.status === "Approved" &&
      h.after &&
      w.items.some(
        (a) =>
          a.id === h.after!.id &&
          Object.entries(a).every(
            ([k, v]) => String(v) === String(h.after![k as keyof Activity]),
          ),
      ),
  );
}
export function outdatedNotice(n: Notice, current: ReturnType<typeof applied>) {
  return (
    !n.decisions?.length ||
    n.decisions.some((id) => !current.some((h) => h.id === id))
  );
}
export function impact(w: Workspace, f: Forecast, date: string) {
  const items = on(w.items, date);
  const approved = applied(w).filter((h) => h.before.date === date);
  const baseline = items.map(
    (a) => approved.find((h) => h.after?.id === a.id)?.before || a,
  );
  const total = (list: Activity[]) =>
    list.reduce((n, a) => n + measure(a, w.school, f).risk, 0);
  return {
    approved,
    totals: [total(baseline), total(items)],
    missing: items.filter((a) => measure(a, w.school, f).missing > 0).length,
    originalMissing: baseline.filter((a) => measure(a, w.school, f).missing > 0)
      .length,
  };
}
export function signature(p: ReturnType<typeof plan>) {
  return JSON.stringify([
    p.action,
    p.reason,
    p.peak,
    p.risk,
    p.missing,
    p.after && summary(p.after),
  ]);
}
export function decide(
  w: Workspace,
  f: Forecast,
  id: string,
  date: string,
  accept: boolean,
  preview: string,
) {
  const a = on(w.items, date).find((v) => v.id === id);
  if (!a || !needsReview(a, w, f)) throw Error("Refresh the schedule");
  const p = plan(a, w, f);
  if (!a.outdoor || signature(p) !== preview || (accept && !p.after))
    throw Error("Forecast or plan changed. Refresh and review again.");
  const original = w.items.find((v) => v.id === id)!;
  const after =
    accept && p.after ? { ...p.after, id: crypto.randomUUID() } : undefined;
  if (after) {
    if (original.weekly)
      w.items = w.items.map((v) =>
        v.id === id ? { ...v, skip: [...v.skip, date] } : v,
      );
    else w.items = w.items.filter((v) => v.id !== id);
    w.items.push(after);
  }
  w.history.unshift({
    id: crypto.randomUUID(),
    original,
    before: a,
    after,
    action: p.action,
    reason: p.reason,
    status: accept ? "Approved" : "Rejected",
    at: Date.now(),
    snapshot: f,
    policy: w.school,
    impact: [p.risk, after ? measure(after, w.school, f).risk : p.risk],
  });
}
export function undo(w: Workspace, id: string) {
  const h = w.history.find((v) => v.id === id && v.status !== "Undone");
  if (!h) throw Error("Decision unavailable");
  if (h.after) {
    const current = w.items.find((v) => v.id === h.after!.id);
    if (
      !current ||
      Object.entries(current).some(
        ([k, v]) => String(v) !== String(h.after![k as keyof Activity]),
      )
    )
      throw Error("Activity changed since approval");
    const rest = w.items.filter((v) => v.id !== current.id);
    const issue = conflict(
      { ...h.before, weekly: false, skip: [] },
      rest,
      w.school,
    );
    if (issue) throw Error(issue);
    const series = rest.find((v) => v.id === h.original.id);
    if (
      h.original.weekly &&
      (!series ||
        !series.skip.includes(h.before.date) ||
        Object.entries(series).some(
          ([k, v]) => k !== "skip" && v !== h.original[k as keyof Activity],
        ))
    )
      throw Error("Series changed since approval");
    if (series) series.skip = series.skip.filter((d) => d !== h.before.date);
    else rest.push(h.original);
    w.items = rest;
  }
  h.status = "Undone";
}
