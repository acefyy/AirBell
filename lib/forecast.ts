import { z } from "zod";
import { DateTime } from "luxon";
import type { School, Forecast } from "./model";
const series = z.array(z.number().nonnegative().nullable());
const response = z.object({
  hourly_units: z.object({
    us_aqi: z.literal("USAQI"),
    time: z.literal("unixtime"),
    pm2_5: z.literal("μg/m³"),
    pm10: z.literal("μg/m³"),
  }),
  hourly: z.object({
    time: z.array(z.number().int()),
    us_aqi: series,
    pm2_5: series,
    pm10: series,
  }),
});
export function normalize(input: unknown): Forecast {
  const { hourly: h } = response.parse(input);
  if ([h.us_aqi, h.pm2_5, h.pm10].some((v) => v.length !== h.time.length))
    throw Error("Incomplete forecast");
  return {
    at: Date.now(),
    demo: false,
    hours: h.time.map((v, i) => {
      if (i && v - h.time[i - 1] !== 3600) throw Error("Invalid time");
      return {
        t: v * 1000,
        aqi: h.us_aqi[i] === null ? null : Math.round(h.us_aqi[i]!),
        pm: h.pm2_5[i],
        dust: h.pm10[i],
      };
    }),
  };
}
export function example(s: School): Forecast {
  const start = DateTime.fromISO("2026-12-28", { zone: s.zone }).toMillis();
  return {
    demo: true,
    at: start,
    hours: Array.from({ length: 120 }, (_, i) => {
      const aqi =
        [
          136, 147, 153, 166, 174, 179, 186, 182, 164, 142, 126, 109, 88, 73,
          61, 53, 49, 55, 69, 84, 96, 107, 122, 131,
        ][i % 24] -
        Math.floor(i / 24) * 12;
      return {
        t: start + i * 3600000,
        aqi,
        pm: Math.round(aqi * 0.48),
        dust: Math.round(aqi * 0.85),
      };
    }),
  };
}
const cache = new Map<string, Forecast>();
export async function forecast(
  s: School,
  demo: boolean,
  refresh = false,
): Promise<Forecast> {
  if (demo) return example(s);
  const key = "latitude=" + s.lat.toFixed(4) + "&longitude=" + s.lon.toFixed(4);
  const old = cache.get(key);
  if (old && Date.now() - old.at < (refresh ? 60000 : 900000)) return old;
  try {
    const r = await fetch(
      "https://air-quality-api.open-meteo.com/v1/air-quality?" +
        key +
        "&hourly=us_aqi,pm2_5,pm10&timeformat=unixtime&timezone=GMT&forecast_days=5",
      { cache: "no-store", signal: AbortSignal.timeout(6000) },
    );
    if (!r.ok) throw Error();
    const f = normalize(await r.json());
    if (cache.size > 500) cache.clear();
    cache.set(key, f);
    return f;
  } catch {
    cache.delete(key);
    return { at: old?.at || 0, demo: false, hours: [] };
  }
}
