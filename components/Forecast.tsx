"use client";
import { Button, ButtonLink } from "@/components/base/buttons/button";

import { useState } from "react";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { cx } from "@/utils/cx";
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
import { type School, type Forecast } from "@/lib/model";
import { tone } from "@/lib/aqi-tone";
export function ForecastChart({
  f,
  s,
  date,
  refresh,
}: {
  f: Forecast;
  s: School;
  date: string;
  refresh: (() => void) | undefined;
}) {
  const [metric, select] = useState<"aqi" | "pm" | "dust">("aqi");
  const labels = { aqi: "US AQI", pm: "PM₂.₅", dust: "PM₁₀" };
  const local = (t: number) => DateTime.fromMillis(t, { zone: s.zone });
  const start = DateTime.fromISO(date + "T" + s.open, {
    zone: s.zone,
  }).toMillis();
  const end = DateTime.fromISO(date + "T" + s.close, {
    zone: s.zone,
  }).toMillis();
  const data = f.hours
    .filter((h) => h.t < end && h.t + 3600000 > start)
    .map((h) => ({ ...h, time: local(h.t).toFormat("HH:mm") }));
  const incomplete =
    data.length > 0 &&
    (data[0].t > start ||
      data.at(-1)!.t + 3600000 < end ||
      data.some((h) => h[metric] === null));
  const current =
    data.find((h) => h.t <= f.at && h.t + 3600000 > f.at) || data[0];
  const q = current?.aqi ?? null;
  return (
    <section className="panel chart">
      <div className="row spread wrap">
        <h2>Air quality forecast</h2>
        <SegmentedControl
          aria-label="Pollutant"
          selectedKeys={[metric]}
          onSelectionChange={(keys) =>
            select(keys.has("pm") ? "pm" : keys.has("dust") ? "dust" : "aqi")
          }
        >
          {Object.entries(labels).map(([k, v]) => (
            <SegmentedControlItem key={k} id={k}>
              {v}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
      {data.length ? (
        <>
          <div className="row wrap">
            <strong className="text-display-4-medium text-text-primary">
              {current[metric] ?? "N/A"}
            </strong>
            <span className="text-body-medium text-text-secondary">
              {metric === "aqi" ? "US AQI" : "µg/m³"} at {current.time}
            </span>
            {metric === "aqi" && (
              <span className={cx("tag", tone(q))}>{category(q)}</span>
            )}
          </div>
          <div className="h-48 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 12, right: 22, bottom: 2, left: -18 }}
              >
                <defs>
                  <linearGradient id="hourly" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor="var(--color-chart-1)"
                      stopOpacity={0.26}
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--color-chart-1)"
                      stopOpacity={0.01}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="3 3"
                  stroke="var(--color-separator-border)"
                />
                <XAxis
                  tick={{ fill: "var(--color-text-tertiary)" }}
                  dataKey="time"
                  interval="preserveStartEnd"
                  axisLine={false}
                  tickLine={false}
                  fontSize={12}
                />
                <YAxis
                  tick={{ fill: "var(--color-text-tertiary)" }}
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    borderColor: "var(--color-border-button-default)",
                    background: "var(--color-background-primary-default)",
                  }}
                />
                {metric === "aqi" && (
                  <ReferenceLine
                    y={s.limit}
                    stroke="var(--color-text-secondary)"
                    strokeDasharray="5 4"
                    ifOverflow="extendDomain"
                  />
                )}
                {metric === "aqi" && s.precautionLimit && (
                  <ReferenceLine
                    y={s.precautionLimit}
                    stroke="var(--color-text-tertiary)"
                    strokeDasharray="2 4"
                  />
                )}
                <Area
                  type="monotone"
                  dataKey={metric}
                  name={labels[metric]}
                  stroke="var(--color-chart-1)"
                  fill="url(#hourly)"
                  strokeWidth={2.5}
                  dot={{
                    r: 3,
                    fill: "var(--color-background-primary-default)",
                  }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          {incomplete && (
            <p className="text-body-2-medium text-text-secondary">
              Some school hours have no {labels[metric]} forecast.
            </p>
          )}
          <p className="text-caption-1-regular text-text-secondary">
            {s.open}–{s.close} ·{" "}
            {metric === "aqi"
              ? "School review threshold " +
                s.limit +
                " US AQI" +
                (s.precautionLimit
                  ? " · Extra precautions " +
                    s.precautionLimit +
                    " US AQI (dotted)"
                  : "")
              : "Hourly concentration in µg/m³"}
          </p>
        </>
      ) : (
        <p>
          Forecast unavailable for these hours. Review outdoor plans manually.
        </p>
      )}
      {!f.demo && (
        <div className="flex flex-wrap items-start justify-between gap-2 border-t border-separator-border pt-3">
          <ForecastDetails f={f} s={s} />
          <Button
            variant="ghost"
            size="small"
            disabled={!refresh}
            onClick={refresh}
          >
            Refresh forecast
          </Button>
        </div>
      )}
    </section>
  );
}
function ForecastDetails({ f, s }: { f: Forecast; s: School }) {
  const stamp = (t: number) =>
    DateTime.fromMillis(t, { zone: s.zone }).toFormat("dd LLL HH:mm");
  return (
    <details className="min-w-0 grow basis-56 text-body-2-regular text-text-secondary">
      <summary className="cursor-pointer rounded-md py-1.5 text-body-2-medium outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring">
        {source(f.demo)} · Forecast details
      </summary>
      <p>
        {f.hours.length
          ? "Area model retrieved " +
            stamp(f.at) +
            " · through " +
            stamp(f.hours.at(-1)!.t + 3600000)
          : "Unavailable or stale"}{" "}
        · {s.zone}
      </p>
      <p>
        Local orders take precedence. Check indoor conditions and official
        advice. This planner cannot guarantee safety.
      </p>
      <div className="flex flex-wrap gap-2 pt-2">
        <ButtonLink
          variant="ghost"
          size="small"
          href="https://open-meteo.com/en/docs/air-quality-api"
        >
          Open-Meteo
        </ButtonLink>
        <ButtonLink
          variant="ghost"
          size="small"
          href="https://atmosphere.copernicus.eu/"
        >
          CAMS
        </ButtonLink>
        <ButtonLink
          variant="ghost"
          size="small"
          href="https://document.airnow.gov/air-quality-and-outdoor-guidance-for-schools.pdf"
        >
          AirNow schools guide
        </ButtonLink>
        <ButtonLink
          variant="ghost"
          size="small"
          href="https://www.who.int/news-room/questions-and-answers/item/air-pollution-personal-interventions-and-risk-communication"
        >
          WHO air pollution guidance
        </ButtonLink>
      </div>
    </details>
  );
}
