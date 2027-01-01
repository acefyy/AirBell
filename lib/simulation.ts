import { z } from "zod";
import { minutes } from "./model";
import { replay } from "./replay";

const people = z.number().int().min(1).max(100000);
function session<T extends string>(type: T, max: number) {
  return z.object({
    type: z.literal(type),
    people,
    duration: z.number().int().min(5).max(max),
  });
}
export const scenarioSchema = z
  .object({
    open: z.iso
      .time({ precision: -1 })
      .refine((t) => t >= "06:00" && t <= "07:30"),
    close: z.iso
      .time({ precision: -1 })
      .refine((t) => t >= "14:00" && t <= "18:00"),
    limit: z.number().int().min(51).max(101),
    flexible: z.boolean(),
    hall: z.boolean(),
    gym: z.boolean(),
    hallForPE: z.boolean(),
    hallCapacity: people,
    gymCapacity: people,
    sessions: z.tuple([
      session("Assembly", 45),
      session("Physical education", 45),
      session("Recess", 45),
      session("Sports", 120),
    ]),
  })
  .refine((s) => minutes(s.close) >= 780 + s.sessions[3].duration, {
    message: "Football must finish before school closes.",
  });
export type Scenario = z.infer<typeof scenarioSchema>;
export const standardScenario: Scenario = {
  open: "07:00",
  close: "15:00",
  limit: 101,
  flexible: true,
  hall: true,
  gym: true,
  hallForPE: true,
  hallCapacity: 180,
  gymCapacity: 30,
  sessions: [
    { type: "Assembly", people: 180, duration: 30 },
    { type: "Physical education", people: 30, duration: 45 },
    { type: "Recess", people: 40, duration: 20 },
    { type: "Sports", people: 30, duration: 60 },
  ],
};
export const sessionLabels = ["Assembly", "PE", "Recess", "Football"];
export const starts = ["07:30", "08:15", "10:15", "13:00"];
export function simulateDay(date: string, s: Scenario, pause: boolean) {
  const paused = pause && date.startsWith("2024-11");
  const p = replay(date, true, paused, s.hall && s.hallForPE, s);
  return {
    date,
    paused,
    before: p.breakdown ? p.before : null,
    after: p.breakdown ? p.after : null,
    indoors: p.breakdown?.indoors ?? null,
    shifted: p.breakdown?.shifted ?? null,
    weighted: p.breakdown?.participantMinutes ?? null,
  };
}
export type SimulationRow = ReturnType<typeof simulateDay>;
export function summarize(rows: SimulationRow[]) {
  let before = 0,
    after = 0,
    indoors = 0,
    shifted = 0,
    weighted = 0,
    covered = 0,
    remaining = 0;
  for (const row of rows) {
    if (
      row.before === null ||
      row.after === null ||
      row.indoors === null ||
      row.shifted === null ||
      row.weighted === null
    )
      continue;
    covered++;
    before += row.before;
    after += row.after;
    indoors += row.indoors;
    shifted += row.shifted;
    weighted += row.weighted;
    if (row.after > 0) remaining++;
  }
  return {
    covered,
    before,
    after,
    indoors,
    shifted,
    weighted,
    remaining,
    reduction: before ? (100 * (before - after)) / before : null,
  };
}
export function simulationCsv(rows: SimulationRow[], s: Scenario) {
  const headings = sessionLabels.flatMap((n) => [
    n.toLowerCase() + "_people",
    n.toLowerCase() + "_min",
  ]);
  return [
    [
      "date_pk",
      "paused",
      "original_flagged_min",
      "planned_flagged_min",
      "moved_indoors_min",
      "rescheduled_min",
      "fewer_flagged_participant_min",
      "open",
      "close",
      "threshold_us_aqi",
      "flexible",
      "hall_capacity",
      "hall_for_pe",
      "gym_capacity",
      ...headings,
    ].join(","),
    ...rows.map((r) =>
      [
        r.date,
        r.paused,
        r.before,
        r.after,
        r.indoors,
        r.shifted,
        r.weighted,
        s.open,
        s.close,
        s.limit,
        s.flexible,
        s.hall ? s.hallCapacity : 0,
        s.hall && s.hallForPE,
        s.gym ? s.gymCapacity : 0,
        ...s.sessions.flatMap((x) => [x.people, x.duration]),
      ].join(","),
    ),
  ].join("\r\n");
}
