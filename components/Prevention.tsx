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

import { Button } from "./ui";
import type { Run } from "./Forms";
import type { ScheduleProps } from "./Schedule";
import { day, on, shift, type PreventionRecord } from "@/lib/model";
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
  const week = Array.from({ length: 7 }, (_, i) => shift(date, i - 6));
  const reports = week.map((d) => w.prevention?.find((r) => r.date === d));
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
          {precaution.map((a) => (
            <div className="line row spread wrap" key={a.id}>
              <div>
                <strong>{a.name}</strong>
                <small className="block">
                  {a.start} to {a.end} · Review from{" "}
                  {reviewThreshold(a, w.school)} US AQI outdoors
                </small>
              </div>
              <Chip color={needsReview(a, w, f) ? "orange" : "neutral"}>
                {needsReview(a, w, f)
                  ? "Needs review"
                  : a.outdoor
                    ? "No pending review"
                    : "Indoors"}
              </Chip>
            </div>
          ))}
        </section>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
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
            Record whether staff received a report of breathing symptoms during
            activities. Keep names, diagnoses and medical details out of
            AirBell.
          </p>
          <Select
            label="Staff observation"
            selectedKey={record.observation}
            onSelectionChange={(key) => {
              if (key === "unknown" || key === "none" || key === "reported")
                setRecord((r) => ({
                  ...r,
                  observation: key,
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
                  setRecord((r) => ({ ...r, referred: checked }))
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
        <p className="text-body-2-regular">
          School-level reports and response status. A blank day means no check
          was recorded.
        </p>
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
    </>
  );
}
