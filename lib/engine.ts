import { DateTime } from "luxon";
import {
  day,
  minutes,
  clock,
  on,
  type Activity,
  type Decision,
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
function localTime(date: string, time: string, zone: string) {
  const value = DateTime.fromISO(date + "T" + time, { zone });
  return value.isValid &&
    value.toFormat("HH:mm") === time &&
    value.getPossibleOffsets().length === 1
    ? value.toMillis()
    : null;
}
function calendarIssue(a: Pick<Activity, "date" | "start" | "end">, s: School) {
  if (
    !s.days.includes(day(a.date).weekday) ||
    a.start < s.open ||
    a.end > s.close
  )
    return "Outside teaching days or hours";
  if ([a.start, a.end].some((t) => localTime(a.date, t, s.zone) === null))
    return "Invalid or ambiguous local time";
  return "";
}
function sharedResource(a: Activity, b: Activity) {
  const match = (x?: string, y?: string) =>
    !!x?.trim() && x.trim().toLowerCase() === y?.trim().toLowerCase();
  return (
    match(a.name, b.name) ||
    match(a.staff, b.staff) ||
    match(a.room, b.room) ||
    match(a.cohort, b.cohort)
  );
}
export function conflict(a: Activity, items: Activity[], s: School) {
  const issue = calendarIssue(a, s);
  if (issue) return issue;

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
      if (sharedResource(a, b)) return "Conflicts with " + b.name;
    }
  }
  return "";
}
export function changeOccurrence(
  w: Workspace,
  id: string,
  date: string,
  replacement?: Activity,
) {
  const series = w.items.find((a) => a.id === id);
  if (!series?.weekly || !on([series], date).length)
    throw Error("This weekly occurrence is unavailable.");
  const next = w.items.map((a) =>
    a === series ? { ...a, skip: [...a.skip, date] } : a,
  );
  if (replacement) {
    if (
      replacement.date !== date ||
      replacement.weekly ||
      replacement.id !== id
    )
      throw Error("Edit only the selected date.");
    const event = { ...replacement, id: crypto.randomUUID(), skip: [] };
    const issue = conflict(event, next, w.school);
    if (issue) throw Error(issue);
    next.push(event);
  }
  w.items = next;
}
export function reviewThreshold(
  a: Pick<Activity, "extraPrecautions">,
  s: School,
) {
  return a.extraPrecautions
    ? Math.min(s.precautionLimit ?? s.limit, s.limit)
    : s.limit;
}
export function measure(
  a: Pick<Activity, "date" | "start" | "end" | "outdoor" | "extraPrecautions">,
  s: School,
  f: Forecast,
  checkedAt = Date.now(),
) {
  const start = localTime(a.date, a.start, s.zone);
  const end = localTime(a.date, a.end, s.zone);
  if (start === null || end === null || end <= start)
    return {
      risk: 0,
      peak: null,
      missing: a.outdoor ? Math.max(0, minutes(a.end) - minutes(a.start)) : 0,
    };
  let missing = (end - start) / 60000,
    risk = 0,
    max = 0;
  if (f.demo || checkedAt - f.at < 3600000)
    for (const h of f.hours) {
      const overlap =
        (Math.min(h.t + 3600000, end) - Math.max(start, h.t)) / 60000;
      if (overlap <= 0 || h.aqi === null) continue;
      missing -= overlap;
      max = Math.max(max, h.aqi);
      if (a.outdoor && h.aqi >= reviewThreshold(a, s)) risk += overlap;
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
    if (
      busy.some(
        (x) =>
          x.start < end &&
          x.end > start &&
          (!moving?.cohort?.trim() ||
            !x.cohort?.trim() ||
            !moving.staff.trim() ||
            !x.staff.trim() ||
            sharedResource(moving, x)),
      )
    )
      continue;
    if (
      !f.demo &&
      DateTime.fromISO(date + "T" + start, { zone: s.zone }).toMillis() <= now
    )
      continue;
    const slot = { date, start, end, outdoor: true };
    const peak = measure(slot, s, f).peak;
    if (
      peak !== null &&
      peak < reviewThreshold(moving ?? {}, s) &&
      !calendarIssue(slot, s)
    )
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
  if (!risk) return result("Keep", "Below the activity’s review threshold");
  let why =
    risk +
    " min at or above the " +
    (a.extraPrecautions && s.precautionLimit ? "respiratory" : "school") +
    " threshold of " +
    reviewThreshold(a, s) +
    " US AQI. ";
  const base = { ...a, weekly: false, skip: [] };
  if (
    a.alternative &&
    s.rooms
      .split(",")
      .map((x) => x.trim())
      .includes(a.alternative)
  ) {
    const inside = { ...base, outdoor: false, room: a.alternative };
    const limit = s.roomLimits?.find((rule) => rule.room === a.alternative);
    if (
      limit?.unavailable === a.date ||
      limit?.extraDates?.includes(a.date) ||
      limit?.blockedWeekdays?.includes(day(a.date).weekday)
    )
      why += a.alternative + " is unavailable on this date. ";
    else if (limit?.capacity && !a.groupSize)
      why += "Enter group size to check capacity in " + a.alternative + ". ";
    else if (limit?.capacity && a.groupSize && a.groupSize > limit.capacity)
      why +=
        a.alternative +
        " holds " +
        limit.capacity +
        " people for a group of " +
        a.groupSize +
        ". ";
    else if (!conflict(inside, w.items, s))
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
    if (!sameActivity(baseline, a, true)) return false;
    if (
      !h.policy ||
      Object.keys(w.school).some((key) => {
        const k = key as keyof School;
        return JSON.stringify(w.school[k]) !== JSON.stringify(h.policy[k]);
      })
    )
      return false;
    if (
      h.status === "Rejected" &&
      h.proposal &&
      h.proposal !== signature(plan(a, w, f))
    )
      return false;
    return f.at === h.snapshot.at && f.hours.length === h.snapshot.hours.length;
  });
}
function sameActivity(a: Activity, b: Activity, ignoreSkippedDates = false) {
  return (
    (Object.keys(a) as (keyof Activity)[]).every(
      (key) =>
        (ignoreSkippedDates && key === "skip") ||
        JSON.stringify(a[key]) === JSON.stringify(b[key]),
    ) && Object.keys(a).length === Object.keys(b).length
  );
}
export function applied(w: Workspace): Decision[] {
  const active = w.history.filter((h) => h.status === "Approved" && h.after);
  const byResult = new Map(active.map((h) => [h.after!.id, h]));
  const current = active.filter((h) =>
    w.items.some((a) => sameActivity(a, h.after!)),
  );
  return current.map((h) => {
    // Follow consecutive approvals back to the original occurrence. A manual
    // edit breaks the chain and becomes the new comparison baseline.
    let first = h;
    const visited = new Set([h.id]);
    while (true) {
      const prev = byResult.get(first.before.id);
      if (
        !prev ||
        visited.has(prev.id) ||
        !sameActivity(prev.after!, first.before, true)
      )
        break;
      first = prev;
      visited.add(prev.id);
    }
    return first === h
      ? h
      : { ...h, before: first.before, original: first.original };
  });
}
export function noticeOutcomes(changes: Decision[]) {
  const outcomes: NonNullable<Notice["outcomes"]> = {};
  for (const h of changes) {
    const status = h.outcome?.status;
    if (status === "changed" || status === "cancelled") outcomes[h.id] = status;
  }
  return outcomes;
}
export function outdatedNotice(
  n: Pick<Notice, "decisions" | "outcomes">,
  current: Decision[],
) {
  const ids = new Set(n.decisions || []);
  const referenced = current.filter((h) => ids.has(h.id));
  if (!ids.size || referenced.length !== ids.size) return true;
  const outcomes = noticeOutcomes(referenced);
  if (referenced.some((h) => outcomes[h.id] !== n.outcomes?.[h.id]))
    return true;
  const dates = new Set(referenced.map((h) => h.before.date));
  return current.some((h) => dates.has(h.before.date) && !ids.has(h.id));
}
export function retainedMinutes(before: Activity, after: Activity) {
  return Math.min(
    minutes(before.end) - minutes(before.start),
    minutes(after.end) - minutes(after.start),
  );
}
// Compare each occurrence against the same forecast. An unknown interval
// on either side prevents a net benefit claim for the day.
export function compareSchedules(
  pairs: { before: Activity; after: Activity }[],
  s: School,
  f: Forecast,
) {
  const checkedAt = Date.now();
  let indoors = 0,
    shifted = 0,
    participantMinutes = 0,
    withoutSize = 0;
  let missing = 0,
    originalMissing = 0,
    missingMinutes = 0;
  const totals = [0, 0];
  for (const { before, after } of pairs) {
    const a = measure(before, s, f, checkedAt);
    const b = measure(after, s, f, checkedAt);
    totals[0] += a.risk;
    totals[1] += b.risk;
    missingMinutes += a.missing;
    if (a.missing) originalMissing++;
    if (b.missing) missing++;
    const difference = a.risk - b.risk;
    if (after.outdoor) shifted += difference;
    else indoors += difference;
    if (difference && !before.groupSize) withoutSize++;
    participantMinutes += difference * (before.groupSize ?? 0);
  }
  const breakdown =
    missing || originalMissing
      ? null
      : {
          indoors,
          shifted,
          remaining: totals[1],
          participantMinutes: withoutSize ? null : participantMinutes,
          withoutSize,
        };
  return { totals, missing, originalMissing, missingMinutes, breakdown };
}

export function impact(w: Workspace, f: Forecast, date: string) {
  const items = on(w.items, date);
  const approved = applied(w).filter((h) => h.before.date === date);
  const baseline = items.map(
    (a) => approved.find((h) => h.after?.id === a.id)?.before || a,
  );
  return {
    approved,
    ...compareSchedules(
      items.map((after, i) => ({ before: baseline[i], after })),
      w.school,
      f,
    ),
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
    proposal: preview,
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
