import archive from "./lahore.json";
import { normalize } from "./forecast";
import { on, seed, day, shift, clock, minutes } from "./model";
import type { Scenario } from "./simulation";
import { previewDay } from "./day-plan";
import { measure } from "./engine";

export const archiveURL =
  "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=31.52&longitude=74.36&hourly=us_aqi,pm2_5,pm10&timeformat=unixtime&timezone=GMT&start_date=2024-09-01&end_date=2024-11-30";
export const dates = Array.from({ length: 91 }, (_, i) =>
  shift("2024-09-01", i),
).filter((d) => day(d).weekday <= 5);
const data = normalize(archive);
const template = seed("standard");
const timetable = on(template.items, "2026-12-28");
export function replay(
  date: string,
  rooms: boolean,
  restricted: boolean,
  hallForPE = false,
  scenario?: Scenario,
) {
  if (!dates.includes(date)) throw Error("Choose a weekday in the archive");
  const w = { ...template };
  w.school = {
    ...w.school,
    city: "Lahore",
    lat: 31.52,
    lon: 74.36,
    ...(scenario && {
      open: scenario.open,
      close: scenario.close,
      limit: scenario.limit,
      rooms: [scenario.hall && "Main hall", scenario.gym && "Gym"]
        .filter(Boolean)
        .join(", "),
      roomLimits: [
        { room: "Main hall", capacity: scenario.hallCapacity },
        { room: "Gym", capacity: scenario.gymCapacity },
      ],
    }),
    restriction: restricted ? "Simulated local restriction" : "",
  };
  w.items = timetable.map((a, i) => {
    const session = scenario?.sessions.find((s) => s.type === a.type);
    return {
      ...a,
      ...(session && {
        groupSize: session.people,
        end: clock(minutes(a.start) + session.duration),
        flexible: a.flexible && !!scenario?.flexible,
      }),
      id: String(i),
      alternative:
        hallForPE && a.type === "Physical education"
          ? "Main hall"
          : a.alternative,
      date,
      weekly: false,
    };
  });
  const from = day(date).toMillis();
  const f = {
    ...data,
    demo: true,
    hours: data.hours.filter((h) => h.t >= from && h.t < from + 86400000),
  };
  const plan = previewDay(
    w,
    f,
    date,
    new Set(),
    rooms ? [] : ["Main hall", "Gym"],
  );
  const hours = f.hours
    .map((h) => ({
      time: clock((h.t - from) / 60000 + 300),
      aqi: h.aqi,
    }))
    .filter(
      (h) =>
        h.time < w.school.close &&
        minutes(h.time) + 60 > minutes(w.school.open),
    );
  return {
    ...plan,
    hours,
    events: w.items
      .filter((a) => a.outdoor)
      .map((a) => ({
        name: a.name,
        start: a.start,
        peak: measure(a, w.school, f).peak,
        flagged: measure(a, w.school, f).risk,
        proposal: plan.rows.find((r) => r.a.id === a.id)?.p,
      })),
  };
}

// Evaluate every weekday, including days when no proposal is possible.
export function seasonReplay() {
  return dates.map((date) => {
    const timing = replay(date, false, false);
    const combined = replay(date, true, false);
    const expanded = replay(date, true, false, true);
    const complete =
      !timing.incomplete && !combined.incomplete && !expanded.incomplete;
    return {
      date,
      original: complete ? combined.before : null,
      timing: complete ? timing.after : null,
      combined: complete ? combined.after : null,
      expanded: complete ? expanded.after : null,
    };
  });
}

export type ReplayDay = ReturnType<typeof seasonReplay>[number];

export function compareSeason(days: ReplayDay[], pauseNovember: boolean) {
  const rows = days.map((row) => {
    const paused = pauseNovember && row.date.startsWith("2024-11");
    return paused
      ? {
          ...row,
          paused,
          timing: row.original,
          combined: row.original,
          expanded: row.original,
        }
      : { ...row, paused };
  });
  let original = 0,
    timing = 0,
    combined = 0,
    expanded = 0,
    covered = 0,
    remainingDays = 0,
    flaggedDays = 0;
  for (const row of rows) {
    if (
      row.original === null ||
      row.timing === null ||
      row.combined === null ||
      row.expanded === null
    )
      continue;
    covered++;
    original += row.original;
    timing += row.timing;
    combined += row.combined;
    expanded += row.expanded;
    if (row.original) flaggedDays++;
    if (row.combined) remainingDays++;
  }
  return {
    rows,
    original,
    timing,
    combined,
    expanded,
    covered,
    remainingDays,
    flaggedDays,
  };
}
