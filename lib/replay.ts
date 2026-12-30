import archive from "./lahore.json";
import { normalize } from "./forecast";
import { on, seed, day, shift } from "./model";
import { previewDay } from "./day-plan";
import { measure } from "./engine";

export const archiveURL =
  "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=31.52&longitude=74.36&hourly=us_aqi,pm2_5,pm10&timeformat=unixtime&timezone=GMT&start_date=2024-09-01&end_date=2024-11-30";
export const dates = Array.from({ length: 91 }, (_, i) =>
  shift("2024-09-01", i),
).filter((d) => day(d).weekday <= 5);
const data = normalize(archive);
export function replay(date: string, rooms: boolean, restricted: boolean) {
  if (!dates.includes(date)) throw Error("Choose a weekday in the archive");
  const w = seed(rooms ? "standard" : "no-indoor");
  w.school = {
    ...w.school,
    city: "Lahore",
    lat: 31.52,
    lon: 74.36,
    restriction: restricted ? "Simulated local restriction" : "",
  };
  w.items = on(w.items, "2026-12-28").map((a, i) => ({
    ...a,
    id: String(i),
    date,
    weekly: false,
  }));
  const from = day(date).toMillis();
  const f = {
    ...data,
    demo: true,
    hours: data.hours.filter((h) => h.t >= from && h.t < from + 86400000),
  };
  const plan = previewDay(w, f, date);
  const hours = f.hours
    .slice(2, 10)
    .map((h, i) => ({
      time: String(i + 7).padStart(2, "0") + ":00",
      aqi: h.aqi,
    }));
  return {
    ...plan,
    hours,
    events: w.items
      .filter((a) => a.outdoor)
      .map((a) => ({
        name: a.name,
        start: a.start,
        peak: measure(a, w.school, f).peak,
        proposal: plan.rows.find((r) => r.a.id === a.id)?.p,
      })),
  };
}
