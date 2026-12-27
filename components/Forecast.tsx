"use client";
import {
  AreaChart,
  Area,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
  ReferenceLine,
  CartesianGrid,
} from "recharts";
import { DateTime } from "luxon";
import { category, source } from "@/lib/engine";
import { minutes, type School, type Forecast } from "@/lib/model";
import {tone} from "@/lib/aqi-tone";
export function ForecastChart({
  f,
  s,
  date,
}: {
  f: Forecast;
  s: School;
  date: string;
}) {
  const local = (t: number) => DateTime.fromMillis(t, { zone: s.zone });
  const data = f.hours
    .map((h) => ({
      ...h,
      time: local(h.t).toFormat("HH:mm"),
      date: local(h.t).toISODate(),
    }))
    .filter(
      (h) =>
        h.date === date &&
        minutes(h.time) >= minutes(s.open) - 59 &&
        h.time < s.close,
    );
  const current =
    data.find((h) => h.t <= f.at && h.t + 3600000 > f.at) || data[0];
  const q = current?.aqi ?? null;
  return (
    <section className="panel chart">
      <div className="row spread wrap">
        <h2>School hours</h2>
        <span className="muted">
          {s.open}–{s.close} · {s.zone}
        </span>
      </div>
      {data.length ? (
        <>
          <div className="row wrap">
            <strong className="value">{q ?? "—"}</strong>
            <span>US AQI at {current.time}</span>
            <b className={"tag " + tone(q)}>{category(q)}</b>
            <small>
              PM₂.₅ {current.pm ?? "—"} · PM₁₀ {current.dust ?? "—"} µg/m³
            </small>
          </div>
          <div style={{ height: 210 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 12, right: 22, bottom: 2, left: -18 }}
              >
                <CartesianGrid vertical={false} stroke="var(--edge)" />
                <XAxis
                  tick={{ fill: "var(--muted)" }}
                  dataKey="time"
                  axisLine={false}
                  tickLine={false}
                  fontSize={12}
                />
                <YAxis
                  tick={{ fill: "var(--muted)" }}
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                />
                <Tooltip />
                <ReferenceLine
                  y={s.limit}
                  stroke="var(--ink)"
                  strokeDasharray="5 4"
                  ifOverflow="extendDomain"
                />
                <Area
                  type="linear"
                  dataKey="aqi"
                  name="US AQI"
                  stroke="var(--blue)"
                  fill="var(--sky)"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <small>Dashed line · review from {s.limit} US AQI</small>
        </>
      ) : (
        <p>
          Forecast unavailable for these hours. Review outdoor plans manually.
        </p>
      )}
    </section>
  );
}
export function Credit({ f, s }: { f: Forecast; s: School }) {
  const stamp = (t: number) =>
    DateTime.fromMillis(t, { zone: s.zone }).toFormat("dd LLL HH:mm");
  return (
    <footer>
      <b>{source(f.demo)} · US AQI</b> ·{" "}
      {f.hours.length
        ? (f.demo ? "Simulated" : "Area model retrieved " + stamp(f.at)) +
          " · through " +
          stamp(f.hours.at(-1)!.t + 3600000)
        : "Unavailable or stale"}{" "}
      · {s.zone}
      <p>
        Local orders take precedence. Check indoor conditions and official
        advice. This planner cannot guarantee safety.
      </p>
      <a href="https://open-meteo.com/en/docs/air-quality-api">Open-Meteo</a> ·{" "}
      <a href="https://atmosphere.copernicus.eu/">CAMS</a> ·{" "}
      <a href="https://document.airnow.gov/air-quality-and-outdoor-guidance-for-schools.pdf">
        AirNow schools guide
      </a>{" "}
      ·{" "}
      <a href="https://aqi.punjab.gov.pk/health-advisory">Punjab advisories</a>
    </footer>
  );
}
