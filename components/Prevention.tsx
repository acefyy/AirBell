"use client";
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/base/table/table";
import { ButtonLink } from "@/components/base/buttons/button";

import { useState } from "react";
import { RiExternalLinkLine } from "@remixicon/react";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Select, SelectItem } from "@/components/base/select/select";
import { Chip } from "@/components/base/badges/chip";

import { Button, Field } from "./ui";
import { PreventionHistory } from "./PreventionHistory";
import type { Run } from "./Forms";
import type { ScheduleProps } from "./Schedule";
import { preventionSummary } from "@/lib/prevention";
import { day, on, type PreventionRecord } from "@/lib/model";
import { measure, needsReview, reviewThreshold } from "@/lib/engine";

const blank = (date: string): PreventionRecord => ({
  date,
  checkedGuidance: false,
  checkedReadiness: false,
  communicated: false,
  observation: "unknown",
  referred: false,
});
const tasks = [
  ["checkedGuidance", "Checked forecast and applicable local guidance"],
  [
    "checkedReadiness",
    "Confirmed staff readiness and access to existing individual asthma action plans",
  ],
  [
    "communicated",
    "Briefed supervising staff on schedule changes and symptom response",
  ],
] as const;
export function Prevention({
  w,
  f,
  date,
  review,
  go,
  run,
  busy,
}: ScheduleProps & { run: Run; busy: boolean; go: (date: string) => void }) {
  const [record, setRecord] = useState(
    w.prevention?.find((r) => r.date === date) ?? blank(date),
  );
  const previous = w.prevention?.find((r) => r.date === date);
  const events = on(w.items, date);
  const pending = events.filter((a) => needsReview(a, w, f));
  const unknown = events.filter(
    (a) => a.outdoor && measure(a, w.school, f).peak === null,
  );
  const precaution = events.filter((a) => a.extraPrecautions);
  const {
    week,
    reports,
    checked,
    reported,
    matched,
    previous: prior,
    current,
    open,
  } = preventionSummary(w.prevention ?? [], date);
  return (
    <>
      {(pending.length > 0 || precaution.length > 0 || unknown.length > 0) && (
        <section className="panel">
          <div className="row spread wrap">
            <div className="row wrap">
              {pending.length > 0 && (
                <Chip color="orange">{pending.length} to review</Chip>
              )}
              {unknown.length > 0 && (
                <Chip color="orange">{unknown.length} missing forecasts</Chip>
              )}
              {precaution.length > 0 && (
                <Chip color="blue">
                  Extra precautions · {precaution.length}
                </Chip>
              )}
            </div>
            {pending.length > 0 && (
              <Button onClick={() => review(date)}>
                Review flagged activities
              </Button>
            )}
          </div>
          {!!precaution.length && (
            <Table size="sm" aria-label="Extra precautions">
              <TableHeader>
                <TableColumn isRowHeader>Activity</TableColumn>
                <TableColumn>Status</TableColumn>
              </TableHeader>
              <TableBody>
                {precaution.map((a) => (
                  <TableRow key={a.id} id={a.id} textValue={a.name}>
                    <TableCell>
                      <div className="wrap-anywhere">
                        <strong>{a.name}</strong>
                        <small className="block">
                          {a.start} to {a.end} · Review from{" "}
                          {reviewThreshold(a, w.school)} US AQI outdoors
                        </small>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Chip color={needsReview(a, w, f) ? "orange" : "neutral"}>
                        {needsReview(a, w, f)
                          ? "Needs review"
                          : a.outdoor
                            ? "No pending review"
                            : "Indoors"}
                      </Chip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section className="panel">
          <div className="row spread wrap">
            <h2>Staff readiness checklist</h2>
            <Chip color="blue">
              {tasks.filter(([key]) => record[key]).length} of 3
            </Chip>
          </div>
          <small>{day(date).toFormat("cccc, d LLL yyyy")}</small>
          {tasks.map(([key, label]) => (
            <Checkbox
              key={key}
              isSelected={record[key]}
              isDisabled={busy}
              onChange={(checked) =>
                setRecord((r) => ({ ...r, [key]: checked }))
              }
            >
              {label}
            </Checkbox>
          ))}
          <p className="text-body-2-regular">
            Use the school’s existing health and emergency procedures.
          </p>
          <ButtonLink
            variant="secondary"
            size="small"
            className="self-start"
            trailingIcon={RiExternalLinkLine}
            href="https://www.cdc.gov/school-health-conditions/chronic/asthma.html"
            target="_blank"
            rel="noreferrer"
          >
            CDC asthma guide
          </ButtonLink>
        </section>
        <section className="panel">
          <h2>School-wide symptoms</h2>
          <p className="text-body-2-regular">
            Record breathing symptoms reported during activities. Leave out
            names, diagnoses and medical details.
          </p>
          <Field
            type="number"
            min={1}
            max={100000}
            step={1}
            label="School attendance (optional)"
            value={record.attendance ?? ""}
            onChange={(e) =>
              setRecord({
                ...record,
                attendance: e.target.value ? e.target.valueAsNumber : undefined,
              })
            }
          />
          <Select
            label="Staff observation"
            selectedKey={record.observation}
            onSelectionChange={(key) => {
              if (key === "unknown" || key === "none" || key === "reported")
                setRecord((r) => ({
                  ...r,
                  observation: key,
                  incidents: key === "reported" ? r.incidents : undefined,
                  owner: key === "reported" ? r.owner : undefined,
                  review: "Awaiting review",
                  referred: key === "reported" && r.referred,
                }));
            }}
            isDisabled={busy}
          >
            <SelectItem id="unknown">Not checked yet</SelectItem>
            <SelectItem id="none">No reports received</SelectItem>
            <SelectItem id="reported">Breathing symptoms reported</SelectItem>
          </Select>
          {record.observation === "reported" && (
            <div className="rounded-xl bg-background-secondary-default p-3 flex flex-col gap-3">
              <Field
                type="number"
                min={1}
                max={100000}
                step={1}
                label="Reports received (leave blank if count unknown)"
                value={record.incidents ?? ""}
                onChange={(e) =>
                  setRecord({
                    ...record,
                    incidents: e.target.value
                      ? e.target.valueAsNumber
                      : undefined,
                  })
                }
              />
              <Select
                label="Follow-up responsibility"
                selectedKey={record.owner ?? "Unassigned"}
                onSelectionChange={(k) =>
                  setRecord({
                    ...record,
                    owner:
                      k === "Unassigned"
                        ? undefined
                        : (k as PreventionRecord["owner"]),
                  })
                }
              >
                {[
                  "Unassigned",
                  "Health lead",
                  "School office",
                  "Activity lead",
                ].map((v) => (
                  <SelectItem key={v} id={v}>
                    {v}
                  </SelectItem>
                ))}
              </Select>
              <small>
                Assignment is a staff record. Contact the responsible person
                directly.
              </small>
              <p className="text-body-medium">
                {record.referred
                  ? "Staff follow-up recorded"
                  : "Staff follow-up needed"}
              </p>
              <p>
                Follow the school’s health procedures and any individual action
                plan. Seek emergency help for severe breathing difficulty.
              </p>
              <Checkbox
                isSelected={record.referred}
                isDisabled={busy}
                onChange={(checked) =>
                  setRecord((r) => ({
                    ...r,
                    referred: checked,
                    review: checked ? r.review : "Awaiting review",
                  }))
                }
              >
                School health lead notified or school response followed
              </Checkbox>
            </div>
          )}
          <p className="text-body-2-regular">
            Reports can have many causes. AirBell records staff observations and
            follow-up status.
          </p>
          <ButtonLink
            variant="secondary"
            size="small"
            className="self-start"
            trailingIcon={RiExternalLinkLine}
            href="https://www.airnow.gov/education/students/air-pollution-and-health/"
            target="_blank"
            rel="noreferrer"
          >
            AirNow symptom guide
          </ButtonLink>
        </section>
      </div>
      <section className="panel">
        <h2>Prevention action</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Recommended action"
            selectedKey={record.action ?? "Review pending"}
            onSelectionChange={(k) =>
              setRecord({
                ...record,
                action: k as PreventionRecord["action"],
                implemented: false,
                review: "Awaiting review",
              })
            }
          >
            {[
              "Review pending",
              "Brief staff",
              "Review schedule",
              "Check rooms",
            ].map((v) => (
              <SelectItem key={v} id={v}>
                {v}
              </SelectItem>
            ))}
          </Select>
          <Select
            label="Review outcome"
            selectedKey={record.review ?? "Awaiting review"}
            onSelectionChange={(k) =>
              setRecord({ ...record, review: k as PreventionRecord["review"] })
            }
          >
            {[
              "Awaiting review",
              "Further action needed",
              "Review complete",
            ].map((v) => (
              <SelectItem
                key={v}
                id={v}
                isDisabled={
                  v === "Review complete" &&
                  record.observation === "reported" &&
                  !record.referred
                }
              >
                {v}
              </SelectItem>
            ))}
          </Select>
        </div>
        {record.action && record.action !== "Review pending" && (
          <Checkbox
            isSelected={!!record.implemented}
            onChange={(v) => setRecord({ ...record, implemented: v })}
          >
            Staff carried out the recommended action
          </Checkbox>
        )}
      </section>
      <div className="row spread wrap">
        <small aria-live="polite">
          {previous && JSON.stringify(previous) === JSON.stringify(record)
            ? "Saved for this day"
            : "Changes require saving"}
        </small>
        <Button
          variant="primary"
          disabled={busy}
          onClick={() => run({ op: "prevention", record })}
        >
          Save prevention check
        </Button>
      </div>
      <section className="panel">
        <div className="row spread wrap">
          <h2>Seven-day follow-up</h2>
          <Chip>
            {
              reports.filter(
                (r) => r?.observation === "reported" && !r.referred,
              ).length
            }{" "}
            open
          </Chip>
        </div>
        <div
          className="flex flex-col gap-2 rounded-2xl bg-background-secondary-default p-4"
          aria-live="polite"
        >
          <h3>
            Breathing symptoms ·{" "}
            {w.demo ? "fictional observations" : "saved observations"}
          </h3>
          <p>
            {checked
              ? "Reports on " + reported + " of " + checked + " checked days."
              : "No observations recorded this week."}{" "}
            {7 - checked} of 7 days unchecked.
          </p>
          {matched ? (
            <>
              <div className="flex flex-wrap gap-2">
                <Chip color={current > prior ? "orange" : "neutral"}>
                  {current > prior
                    ? "More days with reports"
                    : current < prior
                      ? "Fewer days with reports"
                      : "Same number of report days"}
                </Chip>
              </div>
              <p>
                On the {matched} {matched === 1 ? "weekday" : "weekdays"}{" "}
                checked in both weeks, staff recorded reports on {current} this
                week and {prior} the week before.
              </p>
              {current > prior && (
                <p>
                  Review the reports with the school health lead and check staff
                  readiness.
                </p>
              )}
            </>
          ) : (
            <p>
              Week-to-week comparison needs observations on the same weekday in
              both weeks.
            </p>
          )}
          <small>
            Only checked days count. These records cannot identify individual
            cases, an outbreak or a cause.
          </small>
        </div>
        {open.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p>
              {open.length} open across all dates through{" "}
              {day(date).toFormat("d LLL yyyy")}
            </p>
            {open[0] !== date && (
              <Button size="small" onClick={() => go(open[0])}>
                Review oldest · {day(open[0]).toFormat("d LLL yyyy")}
              </Button>
            )}
          </div>
        )}
        <Table aria-label="Seven-day follow-up">
          <TableHeader>
            <TableColumn isRowHeader>Day</TableColumn>
            <TableColumn>Status</TableColumn>
          </TableHeader>
          <TableBody>
            {week.map((d, i) => {
              const r = reports[i];
              return (
                <TableRow key={d} id={d} textValue={d}>
                  <TableCell>
                    <Button
                      variant={d === date ? "secondary" : "ghost"}
                      size="small"
                      aria-current={d === date ? "date" : undefined}
                      onClick={() => go(d)}
                    >
                      {day(d).toFormat("ccc, d LLL")}
                    </Button>
                  </TableCell>
                  <TableCell>
                    <Chip
                      color={
                        r?.observation === "reported" && !r.referred
                          ? "orange"
                          : "neutral"
                      }
                    >
                      {!r || r.observation === "unknown"
                        ? "Not checked"
                        : r.observation === "none"
                          ? "No reports"
                          : r.referred
                            ? "Follow-up recorded"
                            : "Follow-up needed"}
                    </Chip>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </section>
      <PreventionHistory
        records={w.prevention ?? []}
        date={date}
        go={go}
        demo={w.demo}
      />
    </>
  );
}
