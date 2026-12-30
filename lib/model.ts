import type { NoticeTranslation, NoticeTranslations } from "./notice-language";
import { z } from "zod";
import { DateTime, IANAZone } from "luxon";
const word = z.string().trim().min(1).max(100);
const time = z.iso.time({ precision: -1 });
const headcount = z.number().int().positive().max(100000);
export const profile = z
  .object({
    name: word,
    city: word,
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    zone: word.refine(
      (v) => IANAZone.isValidZone(v),
      "Use a valid IANA timezone",
    ),
    days: z.array(z.number().int().min(1).max(7)).min(1).max(7),
    open: time,
    close: time,
    limit: z.number().int().min(51).max(101),
    precautionLimit: z.number().int().min(51).max(101).optional(),
    rooms: z.string().max(300),
    roomLimits: z
      .array(
        z.object({
          room: z.string().trim().min(1).max(80),
          capacity: headcount.optional(),
          unavailable: z.iso.date().optional(),
          extraDates: z.array(z.iso.date()).max(365).optional(),
          blockedWeekdays: z
            .array(z.number().int().min(1).max(7))
            .max(7)
            .optional(),
        }),
      )
      .max(150)
      .optional(),
    restriction: z.string().max(300),
  })
  .refine((s) => s.close > s.open, "Check school hours")
  .refine(
    (s) => s.precautionLimit === undefined || s.precautionLimit < s.limit,
    {
      path: ["precautionLimit"],
      message: "The respiratory threshold must be below the school threshold",
    },
  );
export const types = [
  "Assembly",
  "Recess",
  "Sports",
  "Physical education",
  "Classroom",
  "Event",
  "Custom",
] as const;
export const activity = z
  .object({
    id: z.uuid(),
    name: word,
    nameUrdu: word.optional(),
    extraPrecautions: z.boolean().optional(),
    groupSize: headcount.optional(),
    cohort: z.string().trim().max(80).optional(),
    type: z.enum(types),
    date: z.iso.date(),
    start: time,
    end: time,
    outdoor: z.boolean(),
    flexible: z.boolean(),
    weekly: z.boolean(),
    intensity: z.enum(["Light", "Moderate", "Vigorous"]),
    priority: z.enum(["Normal", "High"]),
    room: z.string().trim().max(80),
    staff: z.string().trim().max(80),
    alternative: z.string().trim().max(80),
    notes: z.string().max(500),
    skip: z.array(z.iso.date()).default([]),
  })
  .refine((a) => a.start < a.end, "End must follow start");
export type School = z.infer<typeof profile>;
export type Activity = z.infer<typeof activity>;
export type Hour = {
  t: number;
  aqi: number | null;
  pm: number | null;
  dust: number | null;
};
export type Forecast = { hours: Hour[]; at: number; demo: boolean };
export type NoticeForecast = {
  name: string;
  nameUrdu?: string;
  peak: number | null;
  threshold: number;
  checked: string;
};
export type Notice = {
  id: string;
  title: string;
  body: string;
  school: string;
  date: string;
  published: boolean;
  demo: boolean;
  decisions?: string[];
  outcomes?: Record<string, "changed" | "cancelled">;
  translations?: NoticeTranslations;
  urdu?: NoticeTranslation;
  forecast?: NoticeForecast[];
};
export type Decision = {
  id: string;
  before: Activity;
  after?: Activity;
  action: string;
  status: "Approved" | "Rejected" | "Undone";
  reason: string;
  proposal?: string;
  at: number;
  impact: [number, number];
  snapshot: Forecast;
  policy: School;
  original: Activity;
  outcome?: {
    status: "completed" | "changed" | "cancelled";
    at: number;
    indoorChecked: boolean;
  };
};
export const demoScenario = z.enum(["standard", "no-indoor", "respiratory"]);
export type DemoScenario = z.infer<typeof demoScenario>;
export const preventionRecord = z
  .object({
    date: z.iso.date(),
    checkedGuidance: z.boolean(),
    checkedReadiness: z.boolean(),
    communicated: z.boolean(),
    observation: z.enum(["unknown", "none", "reported"]),
    referred: z.boolean(),
    incidents: headcount.optional(),
    attendance: headcount.optional(),
    owner: z.enum(["Health lead", "School office", "Activity lead"]).optional(),
    action: z
      .enum(["Review pending", "Brief staff", "Review schedule", "Check rooms"])
      .optional(),
    implemented: z.boolean().optional(),
    review: z
      .enum(["Awaiting review", "Further action needed", "Review complete"])
      .optional(),
  })
  .refine(
    (r) =>
      !(r.referred || r.owner || r.incidents) || r.observation === "reported",
    "Only reported days can include counts or follow-up",
  )
  .refine(
    (r) => !r.implemented || (r.action && r.action !== "Review pending"),
    "Choose the action completed",
  )
  .refine(
    (r) =>
      r.review !== "Review complete" ||
      r.observation !== "reported" ||
      r.referred,
    "Record the school response before closing the review",
  );
export type PreventionRecord = z.infer<typeof preventionRecord> & {
  peak?: number;
  forecastAt?: number;
};
export type Workspace = {
  school: School;
  items: Activity[];
  history: Decision[];
  notices: Notice[];
  prevention?: PreventionRecord[];
  demo: boolean;
  scenario?: DemoScenario;
};
export const day = (d: string) => DateTime.fromISO(d, { zone: "utc" });
export const shift = (d: string, n: number) =>
  day(d).plus({ days: n }).toISODate()!;
export const minutes = (t: string) =>
  Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export const clock = (n: number) =>
  String(Math.floor(n / 60)).padStart(2, "0") +
  ":" +
  String(n % 60).padStart(2, "0");
export const today = (s: School, demo: boolean) =>
  demo ? "2026-12-28" : DateTime.now().setZone(s.zone).toISODate()!;
export function on(items: Activity[], date: string) {
  return items
    .filter(
      (a) =>
        a.date === date ||
        (a.weekly &&
          date > a.date &&
          day(date).weekday === day(a.date).weekday),
    )
    .filter((a) => !a.skip.includes(date))
    .map((a) => ({ ...a, date }))
    .sort((a, b) => a.start.localeCompare(b.start));
}
export const empty = (date: string): Activity => ({
  id: crypto.randomUUID(),
  date,
  name: "",
  type: "Event",
  start: "08:00",
  end: "08:30",
  intensity: "Moderate",
  priority: "Normal",
  weekly: false,
  flexible: true,
  outdoor: true,
  room: "",
  staff: "",
  alternative: "",
  notes: "",
  skip: [],
});
export const school: School = {
  name: "",
  city: "Okara",
  lat: 30.81,
  lon: 73.45,
  zone: "Asia/Karachi",
  days: [1, 2, 3, 4, 5],
  open: "07:00",
  close: "15:00",
  rooms: "",
  limit: 101,
  restriction: "",
};
export function seed(scenario: DemoScenario = "standard"): Workspace {
  const date = "2026-12-28";
  return {
    school: {
      ...school,
      name: "Willow Grove School",
      rooms:
        scenario === "no-indoor"
          ? ""
          : scenario === "respiratory"
            ? "Main hall, Gym, Activity room"
            : "Main hall, Gym",
      ...(scenario === "respiratory" ? { precautionLimit: 75 } : {}),
    },
    scenario,
    demo: true,
    ...(scenario === "respiratory"
      ? {
          prevention: Array.from({ length: 9 }, (_, i) => {
            const offset = [-13, -12, -11, -10, -7, -6, -5, -4, -3][i];
            const reported = offset === -12 || offset === -5 || offset === -3;
            return {
              date: shift(date, offset),
              checkedGuidance: true,
              checkedReadiness: true,
              communicated: true,
              observation: reported ? ("reported" as const) : ("none" as const),
              referred: reported,
              attendance: 360 + i,
              incidents: reported ? i + 1 : undefined,
              peak: [120, 144, 135, 154, 102, 126, 168, 111, 148][i],
              action: "Brief staff" as const,
              implemented: true,
              review: "Review complete" as const,
            };
          }),
        }
      : {}),
    history: [],
    notices: [],
    items: [
      [
        "Morning assembly",
        "صبح کی اسمبلی",
        "Assembly",
        "07:30",
        "08:00",
        "Main hall",
      ],
      [
        "Grade 6 PE",
        "چھٹی جماعت کی جسمانی تعلیم",
        "Physical education",
        "08:15",
        "09:00",
        "",
      ],
      ["Science lab", "سائنس لیب", "Classroom", "09:00", "10:00", ""],
      ["Morning recess", "صبح کا وقفہ", "Recess", "10:15", "10:35", ""],
      ["Art workshop", "فن کی سرگرمی", "Classroom", "11:00", "11:40", ""],
      ["Football practice", "فٹ بال کی مشق", "Sports", "13:00", "14:00", "Gym"],
      ...(scenario === "respiratory"
        ? [
            [
              "Outdoor skills club",
              "باہر کھیل کی مشق",
              "Recess",
              "12:00",
              "12:20",
              "Activity room",
            ],
            [
              "Outdoor games club",
              "باہر کھیلوں کا کلب",
              "Recess",
              "12:00",
              "12:20",
              "",
            ],
          ]
        : []),
    ].flatMap(([name, nameUrdu, type, start, end, alternative]) =>
      [0, 1, 2, 3, 4].map((n) => ({
        ...empty(shift(date, n)),
        name,
        nameUrdu,
        // Fictional attendance assumptions for the planning comparison.
        groupSize: type === "Assembly" ? 180 : type === "Recess" ? 40 : 30,
        ...(name === "Outdoor skills club" ? { extraPrecautions: true } : {}),
        type: type as Activity["type"],
        start,
        end,
        alternative: scenario === "no-indoor" ? "" : alternative,
        weekly: true,
        outdoor: type !== "Classroom",
        flexible: type !== "Assembly",
        room: type === "Classroom" ? "Room 2" : "",
        staff:
          name === "Outdoor skills club" ? "Skills club staff" : "School team",
      })),
    ),
  };
}
