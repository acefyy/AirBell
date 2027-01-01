"use client";
import { useState, useMemo } from "react";
import { impactCsv, periodResults } from "@/lib/results";
import { downloadCsv } from "@/lib/download";
import { RiDownload2Line } from "@remixicon/react";
import { day, type Workspace, type Forecast, type Decision } from "@/lib/model";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Button } from "./ui";
import type { Run } from "./Forms";
import { Replay } from "./Replay";

function Outcome({
  change,
  run,
  busy,
}: {
  change: Decision;
  run: Run;
  busy: boolean;
}) {
  const [checked, setChecked] = useState(!!change.outcome?.indoorChecked);
  const indoor = !change.after?.outdoor;
  return (
    <div className="flex flex-col gap-3 border-t border-separator-border pt-3">
      <div className="row spread wrap">
        <strong>
          {change.before.name} · {change.after?.start}
        </strong>
        <small>{change.action}</small>
      </div>
      {indoor && (
        <Checkbox
          isSelected={checked}
          isDisabled={busy || change.outcome?.status === "completed"}
          onChange={setChecked}
        >
          Staff checked indoor air and room suitability
        </Checkbox>
      )}
      <div className="row wrap">
        {[
          ["completed", "Ran as planned"],
          ["changed", "Ran differently"],
          ["cancelled", "Cancelled"],
          ["pending", "Unconfirmed"],
        ].map(([status, label]) => {
          const selected = (change.outcome?.status ?? "pending") === status;
          return (
            <Button
              key={status}
              aria-pressed={selected}
              variant={selected ? "primary" : "secondary"}
              size="small"
              disabled={
                busy ||
                selected ||
                (indoor && !checked && status === "completed")
              }
              onClick={() =>
                run({
                  op: "outcome",
                  id: change.id,
                  status,
                  indoorChecked: checked,
                })
              }
            >
              {label}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
export function Results({
  w,
  f,
  date,
  run,
  busy,
  go,
}: {
  w: Workspace;
  f: Forecast;
  date: string;
  run: Run;
  busy: boolean;
  go: (d: string) => void;
}) {
  const [period, setPeriod] = useState<"week" | "month">("week");
  const r = useMemo(
    () => periodResults(w, f, date, period),
    [w, f, date, period],
  );
  const changes = r.rows.find((x) => x.date === date)?.changes ?? [];
  return (
    <>
      {changes.length > 0 && (
        <section className="panel">
          <h2>What actually ran?</h2>
          <p>
            Record each result after the activity ends. Only “Ran as planned”
            counts as implemented.{" "}
            {w.demo && "In this demo you can simulate results immediately."}
          </p>
          {changes.map((c) => (
            <Outcome key={c.id} change={c} run={run} busy={busy} />
          ))}
        </section>
      )}
      <section className="panel">
        <div className="row spread wrap">
          <h2>
            {period === "week"
              ? "Week of " + day(date).startOf("week").toFormat("d LLL yyyy")
              : day(date).toFormat("LLLL yyyy")}
          </h2>
          <div className="row wrap">
            {(["week", "month"] as const).map((p) => (
              <Button
                key={p}
                aria-pressed={period === p}
                size="small"
                variant={p === period ? "primary" : "secondary"}
                onClick={() => setPeriod(p)}
              >
                {p === "week" ? "Weekly" : "Monthly"}
              </Button>
            ))}
          </div>
        </div>
        {r.rows.length === 0 ? (
          <p>No scheduled outdoor activities in this period.</p>
        ) : (
          <>
            <dl className="grid grid-cols-2 lg:grid-cols-3 gap-2">
              {[
                [
                  "Forecast coverage",
                  r.covered + " / " + r.rows.length + " days",
                ],
                [
                  "Flagged minutes",
                  r.covered ? r.before + " → " + r.after : "Unknown",
                ],
                [
                  "Planned reduction in participant-minutes",
                  r.weighted?.toLocaleString("en-US") ?? "Unknown",
                ],
                ["Minutes retained by moves", r.retained],
                [
                  "Still flagged or missing coverage",
                  r.unresolved + " activities",
                ],
                [
                  "Ran as planned",
                  r.completed + " / " + r.approved + " approved",
                ],
              ].map(([key, value]) => (
                <div
                  key={key}
                  className="rounded-2xl bg-background-secondary-default p-3"
                >
                  <dt className="text-body-2-regular">{key}</dt>
                  <dd className="text-title-3-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="row spread wrap">
              <p>
                {r.pending} unconfirmed · {r.changed} ran differently ·{" "}
                {r.cancelled} cancelled
              </p>
              <Button
                size="small"
                leadingIcon={RiDownload2Line}
                onClick={() =>
                  downloadCsv(
                    `AirBell-${w.demo ? "demo-" : ""}impact-${period}-${day(date).startOf(period).toISODate()}.csv`,
                    impactCsv(r),
                  )
                }
              >
                Download impact CSV
              </Button>
            </div>
            <details>
              <summary className="cursor-pointer text-body-2-medium text-text-secondary">
                Daily totals and calculation details
              </summary>
              <small>
                Flagged and participant-minute comparisons include only fully
                covered days with outdoor activities. They compare planned
                schedules regardless of attendance. Each day uses its latest
                active approval forecast and policy when available, otherwise
                the current forecast. Unknown group sizes can prevent a weighted
                total.
              </small>
              {r.rows.map((row) => (
                <div
                  key={row.date}
                  className="row spread wrap border-t border-separator-border pt-2"
                >
                  <Button size="small" onClick={() => go(row.date)}>
                    {day(row.date).toFormat("ccc, d LLL")}
                  </Button>
                  <span>
                    {row.breakdown
                      ? row.totals.join(" → ") + " flagged min"
                      : "Coverage incomplete"}
                  </span>
                  <small>
                    {row.source} · {row.changes.length} approved
                  </small>
                </div>
              ))}
            </details>
          </>
        )}
      </section>
      <details className="rounded-2xl border border-separator-border p-4">
        <summary className="cursor-pointer text-body-medium">
          Explore the Lahore replay
        </summary>
        <div className="mt-4">
          <Replay />
        </div>
      </details>
    </>
  );
}
