"use client";

import { useEffect, useMemo, useState } from "react";
import { RiDownload2Line, RiRestartLine } from "@remixicon/react";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { ProgressTrack } from "@/components/base/progress/progress";
import { Button, Field } from "./ui";
import { downloadCsv } from "@/lib/download";
import { dates } from "@/lib/replay";
import {
  scenarioSchema,
  standardScenario,
  sessionLabels,
  starts,
  simulateDay,
  summarize,
  simulationCsv,
  type Scenario,
  type SimulationRow,
} from "@/lib/simulation";

const number = new Intl.NumberFormat("en-US");
const format = (n: number) => number.format(n);
const populated = (n: number) => (Number.isFinite(n) ? n : "");

export function SchoolSimulator({
  month,
  pause,
}: {
  month: string;
  pause: boolean;
}) {
  const [school, setSchool] = useState(standardScenario);
  const update = (values: Partial<Scenario>) =>
    setSchool((old) => ({ ...old, ...values }));
  const request = useMemo(
    () => ({ valid: scenarioSchema.safeParse(school), month, pause }),
    [school, month, pause],
  );
  const [finished, setFinished] = useState<{
    request: typeof request;
    rows: SimulationRow[];
  }>();
  // Break the replay into short batches so another edit can cancel it mid-run.
  useEffect(() => {
    const s = request.valid.data;
    if (!s) return;
    const days = dates.filter((d) => d.startsWith(request.month));
    const rows: SimulationRow[] = [];
    let timer = window.setTimeout(step, 180);
    function step() {
      if (!s) return;
      const until = performance.now() + 12;
      do {
        rows.push(simulateDay(days[rows.length], s, request.pause));
      } while (rows.length < days.length && performance.now() < until);
      if (rows.length < days.length) timer = window.setTimeout(step, 0);
      else setFinished({ request, rows });
    }
    return () => window.clearTimeout(timer);
  }, [request]);
  const rows = finished?.request === request ? finished.rows : null;
  const result = rows ? summarize(rows) : null;
  const error = request.valid.error?.issues[0];
  const editSession = (
    index: number,
    key: "people" | "duration",
    value: number,
  ) => {
    const sessions = [...school.sessions] as Scenario["sessions"];
    sessions[index] = { ...sessions[index], [key]: value };
    update({ sessions });
  };
  return (
    <div className="flex flex-col gap-4">
      <div className="row spread wrap">
        <h2>School impact simulator</h2>
        <Button
          size="small"
          leadingIcon={RiRestartLine}
          onClick={() => setSchool(standardScenario)}
        >
          Reset school
        </Button>
      </div>
      <p className="text-body-2-regular text-text-secondary">
        Try removing the hall or reducing its capacity. Both schedules use your
        settings and the same Lahore estimates. No school records change.
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field
          type="time"
          label="Opens (PKT)"
          min="06:00"
          max="07:30"
          value={school.open}
          onChange={(e) => update({ open: e.target.value })}
        />
        <Field
          type="time"
          label="Closes (PKT)"
          min="14:00"
          max="18:00"
          value={school.close}
          onChange={(e) => update({ close: e.target.value })}
        />
        <Field
          type="number"
          label="Review at US AQI"
          min={51}
          max={101}
          value={populated(school.limit)}
          onChange={(e) => update({ limit: e.target.valueAsNumber })}
        />
      </div>
      <Checkbox
        isSelected={school.flexible}
        onChange={(flexible) => update({ flexible })}
      >
        Allow time changes for PE, recess and football
      </Checkbox>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-3">
          <Checkbox
            isSelected={school.hall}
            onChange={(hall) =>
              update({
                hall,
                hallCapacity:
                  hall ||
                  scenarioSchema.shape.hallCapacity.safeParse(
                    school.hallCapacity,
                  ).success
                    ? school.hallCapacity
                    : standardScenario.hallCapacity,
              })
            }
          >
            Hall for assembly
          </Checkbox>
          <Field
            type="number"
            label="Hall capacity"
            min={1}
            max={100000}
            disabled={!school.hall}
            value={populated(school.hallCapacity)}
            onChange={(e) => update({ hallCapacity: e.target.valueAsNumber })}
          />
          <Checkbox
            isDisabled={!school.hall}
            isSelected={school.hall && school.hallForPE}
            onChange={(hallForPE) => update({ hallForPE })}
          >
            Also allow PE in the hall
          </Checkbox>
        </div>
        <div className="flex flex-col gap-3">
          <Checkbox
            isSelected={school.gym}
            onChange={(gym) =>
              update({
                gym,
                gymCapacity:
                  gym ||
                  scenarioSchema.shape.gymCapacity.safeParse(school.gymCapacity)
                    .success
                    ? school.gymCapacity
                    : standardScenario.gymCapacity,
              })
            }
          >
            Gym for football
          </Checkbox>
          <Field
            type="number"
            label="Gym capacity"
            min={1}
            max={100000}
            disabled={!school.gym}
            value={populated(school.gymCapacity)}
            onChange={(e) => update({ gymCapacity: e.target.valueAsNumber })}
          />
        </div>
      </div>
      <details>
        <summary className="cursor-pointer text-body-medium">
          Group sizes and activity lengths
        </summary>
        <p className="mt-2 text-body-2-regular">
          Include staff in each group. Assembly stays at 07:30. The same team
          also teaches science at 09:00–10:00 and art at 11:00–11:40.
        </p>
        {school.sessions.map((session, i) => (
          <div
            key={session.type}
            className="mt-3 grid grid-cols-2 items-center gap-2 sm:grid-cols-3"
          >
            <strong className="col-span-2 sm:col-span-1">
              {sessionLabels[i]} · {starts[i]}
            </strong>
            <Field
              label="People"
              aria-label={sessionLabels[i] + " people"}
              type="number"
              min={1}
              max={100000}
              value={populated(session.people)}
              onChange={(e) => editSession(i, "people", e.target.valueAsNumber)}
            />
            <Field
              label="Minutes"
              aria-label={sessionLabels[i] + " minutes"}
              type="number"
              min={5}
              max={i === 3 ? 120 : 45}
              value={populated(session.duration)}
              onChange={(e) =>
                editSession(i, "duration", e.target.valueAsNumber)
              }
            />
          </div>
        ))}
      </details>
      <div
        className="grid gap-3 rounded-2xl bg-background-secondary-default p-4"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {error ? (
          <p className="text-text-error-primary">
            {error.path.length === 0
              ? error.message
              : error.path[0] === "open"
                ? "Open between 06:00 and 07:30."
                : error.path[0] === "close"
                  ? "Close between 14:00 and 18:00."
                  : error.path[0] === "limit"
                    ? "Enter a whole US AQI from 51 to 101."
                    : error.path[2] === "duration"
                      ? sessionLabels[Number(error.path[1])] +
                        " needs 5 to " +
                        (error.path[1] === 3 ? 120 : 45) +
                        " whole minutes."
                      : "Group sizes and capacities must be whole numbers from 1 to 100,000."}
          </p>
        ) : !result || !rows ? (
          <p>Calculating weekday schedules…</p>
        ) : !result.covered ? (
          <p>No fully covered days for this comparison.</p>
        ) : (
          <>
            <div className="text-title-2-medium text-text-primary">
              {result.reduction === null
                ? "No flagged minutes"
                : result.reduction === 0
                  ? "No reduction in flagged minutes"
                  : (result.reduction < 0.05
                      ? "Under 0.1"
                      : result.reduction.toFixed(1)) +
                    "% fewer flagged minutes"}
            </div>
            {(
              [
                ["Original timetable", result.before],
                ["Your plan", result.after],
              ] as const
            ).map(([name, count], i) => (
              <div key={name} className="grid gap-1">
                <div className="flex justify-between gap-2 text-body-medium">
                  <span>{name}</span>
                  <strong>{format(count)} min</strong>
                </div>
                <ProgressTrack
                  size="lg"
                  percentage={(count * 100) / Math.max(1, result.before)}
                  className={
                    i ? "text-accent-600" : "text-foreground-icon-secondary"
                  }
                />
              </div>
            ))}
            <p className="text-body-2-regular">
              Of the flagged minutes, <strong>{format(result.indoors)}</strong>{" "}
              move indoors and <strong>{format(result.shifted)}</strong> move to
              lower-AQI hours. {result.remaining} of {result.covered} covered
              days still have flagged time.
            </p>
            <div className="border-t border-separator-border pt-3 text-body-medium">
              {format(result.weighted)} fewer flagged participant-minutes
            </div>
            <small>
              Each minute counts once per person in that activity. People can
              appear in several activities. The comparison measures scheduled
              time only. {rows.length - result.covered} days excluded for
              missing data.
            </small>
          </>
        )}
      </div>

      <small>
        Outdoor minutes at or above your review level are flagged. Indoor moves
        assume staff verified the room. The standard replay and day inspector
        keep their original settings.
      </small>
      <div className="row wrap">
        <Button
          disabled={!rows || !result?.covered}
          leadingIcon={RiDownload2Line}
          onClick={() => {
            if (rows)
              downloadCsv(
                "AirBell-simulation-" + (month || "2024") + ".csv",
                simulationCsv(rows, school),
              );
          }}
        >
          Download simulation CSV
        </Button>
      </div>
    </div>
  );
}
