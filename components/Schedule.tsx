"use client";
import { ImpactBreakdown } from "@/components/ImpactBreakdown";
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/base/table/table";

import {
  RiArrowRightLine,
  RiCheckLine,
  RiArrowGoBackLine,
  RiAddLine,
} from "@remixicon/react";
import { DayPlanButton } from "./DayPlan";
import { ProgressTrack } from "@/components/base/progress/progress";
import { useState } from "react";
import { Select, SelectItem } from "@/components/base/select/select";
import { Chip } from "@/components/base/badges/chip";

import {
  day,
  on,
  shift,
  type Activity,
  type Workspace,
  type Forecast,
  minutes,
} from "@/lib/model";
import {
  measure,
  plan,
  summary,
  source,
  needsReview,
  reviewThreshold,
  retainedMinutes,
  impact,
  signature,
} from "@/lib/engine";

import { Modal, Button } from "./ui";
import type { Run } from "./Forms";
export type ScheduleProps = {
  w: Workspace;
  f: Forecast;
  date: string;
  edit: (a: Activity) => void;
  review: (d: string) => void;
};
export function pending(w: Workspace, f: Forecast, d: string) {
  return on(w.items, d).filter((a) => needsReview(a, w, f));
}
export type ScheduleFilter =
  "all" | "outdoor" | "indoor" | "review" | "precautions";
const filters: Record<ScheduleFilter, string> = {
  all: "All activities",
  outdoor: "Outdoor",
  indoor: "Indoor",
  review: "Needs review",
  precautions: "Extra precautions",
};
export function ScheduleFilterControl({
  filter,
  change,
}: {
  filter: ScheduleFilter;
  change: (value: ScheduleFilter) => void;
}) {
  return (
    <Select
      aria-label="Show activities"
      selectedKey={filter}
      onSelectionChange={(key) => {
        if (key && Object.hasOwn(filters, key)) change(key as ScheduleFilter);
      }}
    >
      {Object.entries(filters).map(([id, label]) => (
        <SelectItem key={id} id={id}>
          {label}
        </SelectItem>
      ))}
    </Select>
  );
}
export function filterActivities(
  activities: Activity[],
  filter: ScheduleFilter,
  w: Workspace,
  f: Forecast,
) {
  return activities.filter(
    (a) =>
      filter === "all" ||
      (filter === "outdoor" && a.outdoor) ||
      (filter === "indoor" && !a.outdoor) ||
      (filter === "precautions" && a.extraPrecautions) ||
      (filter === "review" && needsReview(a, w, f)),
  );
}
export function ActivityTable({
  items,
  w,
  f,
  open,
  label,
  action = "Edit",
}: Pick<ScheduleProps, "w" | "f"> & {
  items: Activity[];
  open: (a: Activity) => void;
  label: string;
  action?: string;
}) {
  return (
    <div className="@container min-w-0">
      <Table
        aria-label={label}
        size="sm"
        onRowAction={(id) => {
          const a = items.find((a) => a.id === id);
          if (a) open(a);
        }}
      >
        <TableHeader>
          <TableColumn className="@max-[540px]:hidden">Time</TableColumn>
          <TableColumn isRowHeader>Activity</TableColumn>
          <TableColumn className="@max-[540px]:hidden">Conditions</TableColumn>
          <TableColumn className="w-1">
            <span className="sr-only">Action</span>
          </TableColumn>
        </TableHeader>
        <TableBody>
          {items.map((a) => {
            const { peak, risk } = measure(a, w.school, f);
            const air = !a.outdoor
              ? "Indoor"
              : peak === null
                ? "Unknown AQI"
                : peak + " AQI";
            const status = needsReview(a, w, f) ? (
              <Chip color="orange" variant="caption">
                Needs review
              </Chip>
            ) : a.outdoor && (risk || peak === null || w.school.restriction) ? (
              <Chip color="neutral" variant="caption">
                Reviewed
              </Chip>
            ) : null;
            const info = (
              <div className="flex flex-wrap items-center gap-2 text-body-2-regular text-text-secondary">
                {air}
                {status}
              </div>
            );
            return (
              <TableRow
                key={a.id}
                id={a.id}
                textValue={a.name}
                className="cursor-pointer hover:bg-background-secondary-default"
              >
                <TableCell className="@max-[540px]:hidden whitespace-nowrap tabular-nums">
                  {a.start}&ndash;{a.end}
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-1 wrap-anywhere py-1">
                    <span className="tabular-nums @[540px]:hidden">
                      {a.start}&ndash;{a.end}
                    </span>
                    <span className="text-body-medium">{a.name}</span>
                    <span className="text-body-2-regular text-text-secondary">
                      {[
                        a.type,
                        a.room,
                        a.extraPrecautions && "Extra precautions",
                      ]
                        .filter(Boolean)
                        .join(" / ")}
                    </span>
                    <div className="@[540px]:hidden">{info}</div>
                  </div>
                </TableCell>
                <TableCell className="@max-[540px]:hidden">{info}</TableCell>
                <TableCell>
                  <Button
                    size="small"
                    variant="ghost"
                    aria-label={action + " " + a.name + ", " + air}
                    onClick={() => open(a)}
                  >
                    {action}
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

export function Agenda({
  w,
  f,
  date,
  edit,
  review,
  filter = "all",
  openDay,
  add,
}: ScheduleProps & {
  filter?: ScheduleFilter;
  openDay?: (d: string) => void;
  add?: (d: string) => void;
}) {
  const items = filterActivities(on(w.items, date), filter, w, f);
  const count = items.filter((a) => needsReview(a, w, f)).length;
  const title = day(date).toFormat("cccc d LLL");
  return (
    <section className="panel">
      <div className="row spread wrap">
        {openDay ? (
          <Button
            variant="ghost"
            aria-label={"Open daily agenda for " + title}
            trailingIcon={RiArrowRightLine}
            onClick={() => openDay(date)}
          >
            {title}
          </Button>
        ) : (
          <h2>Daily agenda</h2>
        )}
        <div className="row wrap">
          {count > 0 && (
            <Button size="small" onClick={() => review(date)}>
              Review {count} {count === 1 ? "activity" : "activities"}
            </Button>
          )}
          {add && (
            <Button
              size="small"
              variant="ghost"
              leadingIcon={RiAddLine}
              aria-label={"Add activity for " + title}
              onClick={() => add(date)}
            >
              Add
            </Button>
          )}
        </div>
      </div>
      {items.length ? (
        <ActivityTable
          items={items}
          w={w}
          f={f}
          open={edit}
          label={openDay ? title : "Daily agenda"}
        />
      ) : (
        <p>
          {filter === "all"
            ? "No activities scheduled."
            : "No activities match this filter."}
        </p>
      )}
    </section>
  );
}

export function Week(
  props: ScheduleProps & {
    openDay: (date: string) => void;
    add: (date: string) => void;
    filter: ScheduleFilter;
  },
) {
  const { date, w } = props;
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: 7 }, (_, i) =>
        shift(date, 1 - day(date).weekday + i),
      )
        .filter(
          (d) =>
            w.school.days.includes(day(d).weekday) || on(w.items, d).length,
        )
        .map((d) => (
          <Agenda key={d} {...props} date={d} />
        ))}
    </div>
  );
}
export function Review({
  w,
  f,
  date,
  run,
  edit,
  openPlan,
}: ScheduleProps & { run: Run; openPlan: () => void }) {
  const list = pending(w, f, date);
  const [selected, setSelected] = useState<string>();
  return (
    <>
      <section className="panel @container">
        <div className="row spread wrap">
          <div className="flex items-center gap-2">
            <h2>Awaiting review</h2>
            <Chip color={list.length ? "orange" : "neutral"}>
              {list.length}
            </Chip>
          </div>
          {list.length > 1 && <DayPlanButton open={openPlan} />}
        </div>
        {list.length > 1 && (
          <p>
            Each option is for one activity. Preview the day plan to coordinate
            times and rooms across activities.
          </p>
        )}

        {!!list.length && (
          <Table aria-label="Awaiting review">
            <TableHeader>
              <TableColumn isRowHeader>Activity</TableColumn>
              <TableColumn className="@max-[540px]:hidden">
                Individual option
              </TableColumn>
              <TableColumn className="w-1">
                <span className="sr-only">Action</span>
              </TableColumn>
            </TableHeader>
            <TableBody>
              {list.map((a) => {
                const p = plan(a, w, f);
                const suggestion = (
                  <div className="flex flex-col gap-1 wrap-anywhere">
                    {p.action}
                    {p.after && (
                      <span className="text-body-2-regular text-text-secondary">
                        {summary(p.after)}
                      </span>
                    )}
                  </div>
                );
                return (
                  <TableRow key={a.id} id={a.id} textValue={a.name}>
                    <TableCell>
                      <div className="flex flex-col gap-1 wrap-anywhere">
                        {a.name}
                        <span className="text-body-2-regular text-text-secondary">
                          {a.start}&ndash;{a.end} /{" "}
                          {p.peak === null ? "Unknown AQI" : p.peak + " AQI"}
                        </span>
                        <div className="@[540px]:hidden">{suggestion}</div>
                      </div>
                    </TableCell>
                    <TableCell className="@max-[540px]:hidden">
                      {suggestion}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        aria-label={"Review " + a.name}
                        onClick={() => setSelected(a.id)}
                      >
                        Review
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
        {list
          .filter((a) => a.id === selected)
          .map((a) => {
            const p = plan(a, w, f);
            const submit = async (accept: boolean) => {
              if (
                await run({
                  op: "decide",
                  id: a.id,
                  date,
                  accept,
                  preview: signature(p),
                })
              )
                setSelected(undefined);
            };
            return (
              <Modal
                key={a.id}
                title={a.name}
                close={() => setSelected(undefined)}
              >
                <p>{p.reason}</p>
                <div className="comparison row wrap">
                  <div>
                    <small>Original plan</small>
                    {summary(a)}
                  </div>
                  <RiArrowRightLine
                    className="size-5 text-foreground-icon-secondary"
                    aria-hidden
                  />
                  <div>
                    <small>{p.action}</small>
                    <b>
                      {p.after ? summary(p.after) : "Staff decision needed"}
                    </b>
                  </div>
                </div>
                <details>
                  <summary className="cursor-pointer text-body-2-medium text-text-secondary">
                    Activity and forecast details
                  </summary>
                  <small className="mt-2">
                    {!f.demo && source(false) + " · "}
                    {p.peak === null
                      ? "Incomplete coverage"
                      : "Full interval modeled"}{" "}
                    · {a.flexible ? "Flexible" : "Fixed time"} · {a.priority}{" "}
                    priority
                    {a.extraPrecautions &&
                      " · Extra precautions · " +
                        reviewThreshold(a, w.school) +
                        " US AQI threshold"}
                    · {a.alternative || "No indoor alternative"} ·{" "}
                    {a.staff || "No staff assigned"}
                  </small>
                </details>
                <div className="row wrap">
                  {p.after ? (
                    <Button
                      variant="primary"
                      leadingIcon={RiCheckLine}
                      onClick={() => submit(true)}
                    >
                      Approve change
                    </Button>
                  ) : (
                    <Button
                      onClick={() => {
                        setSelected(undefined);
                        edit(a);
                      }}
                    >
                      Edit activity
                    </Button>
                  )}
                  <Button onClick={() => submit(false)}>
                    {p.after ? "Reject" : "Mark reviewed"}
                  </Button>
                </div>
              </Modal>
            );
          })}
        {!list.length && (
          <p>
            No pending recommendations on this day. Check local orders before
            outdoor activities.
          </p>
        )}
      </section>
      {w.history.length > 0 && (
        <section className="panel">
          <h2>Decision history</h2>
          <Table aria-label="Decision history">
            <TableHeader>
              <TableColumn isRowHeader>Activity</TableColumn>
              <TableColumn className="hidden md:table-cell">
                Activity date
              </TableColumn>
              <TableColumn>Action</TableColumn>
            </TableHeader>
            <TableBody>
              {w.history.map((h) => (
                <TableRow key={h.id} id={h.id} textValue={h.before.name}>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1 whitespace-normal">
                      <span className="text-body-medium">
                        {h.before.name} ·{" "}
                        <Chip
                          variant="caption"
                          color={
                            h.status === "Approved"
                              ? "lime"
                              : h.status === "Rejected"
                                ? "orange"
                                : "neutral"
                          }
                        >
                          {h.status}
                        </Chip>
                      </span>
                      <span className="md:hidden text-body-2-regular text-text-secondary">
                        {day(h.before.date).toFormat("d LLL yyyy")}
                      </span>
                      <details className="text-body-2-regular text-text-secondary">
                        <summary className="cursor-pointer text-body-2-medium">
                          {h.action}
                        </summary>
                        <p>{h.reason}</p>
                        {h.after && (
                          <p>
                            {summary(h.before)} → {summary(h.after)} · At
                            decision time {h.impact[0]} → {h.impact[1]} flagged
                            min
                          </p>
                        )}
                      </details>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {day(h.before.date).toFormat("d LLL yyyy")}
                  </TableCell>
                  <TableCell>
                    {h.status !== "Undone" && (
                      <Button
                        size="small"
                        leadingIcon={RiArrowGoBackLine}
                        onClick={() => run({ op: "undo", id: h.id })}
                      >
                        Undo
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      )}
    </>
  );
}
export function Impact({ w, f, date }: ScheduleProps) {
  const { approved, totals, missing, originalMissing, breakdown } = impact(
    w,
    f,
    date,
  );
  const precautionChanges = approved.filter(
    (h) => h.before.extraPrecautions && h.after,
  );
  const preserved = approved
    .filter((h) => h.action !== "Reduce intensity")
    .reduce((n, h) => n + retainedMinutes(h.before, h.after!), 0);
  return (
    <>
      <section className="panel">
        <h2>Outdoor time at or above the limit</h2>
        <p>Each activity uses its own review threshold.</p>
        {totals.map((n, i) => (
          <div key={i}>
            <div className="row spread">
              <b>{i ? "After approval" : "Original"}</b>
              <b>{n} min</b>
            </div>
            <div className="mt-2">
              <ProgressTrack
                size="lg"
                percentage={(n / Math.max(1, ...totals)) * 100}
                className={
                  i ? "text-accent-500" : "text-foreground-icon-secondary"
                }
              />
            </div>
          </div>
        ))}
        <p>
          {preserved} activity minutes preserved through a move indoors or a
          change of time.
        </p>
        {!!approved.length && (
          <details>
            <summary className="cursor-pointer text-body-2-medium text-text-secondary">
              Show impact breakdown
            </summary>
            <div className="mt-3">
              <ImpactBreakdown data={breakdown} demo={!!w.demo} />
            </div>
          </details>
        )}
        {precautionChanges.length > 0 && (
          <Table aria-label="Extra respiratory precautions" size="sm">
            <TableHeader>
              <TableColumn isRowHeader>Extra precautions</TableColumn>
              <TableColumn>Time retained</TableColumn>
            </TableHeader>
            <TableBody>
              {precautionChanges.map(({ id, before, after, policy }) => (
                <TableRow key={id} id={id} textValue={before.name}>
                  <TableCell>
                    <div className="flex flex-col gap-1 wrap-anywhere">
                      {before.name}
                      <small>{summary(after!)}</small>
                      <small>
                        {w.demo ? "Example school policy" : "School policy"} /
                        Review from {reviewThreshold(before, policy)} US AQI at
                        approval
                      </small>
                    </div>
                  </TableCell>
                  <TableCell>
                    {retainedMinutes(before, after!)} of{" "}
                    {minutes(before.end) - minutes(before.start)} min retained
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        {(originalMissing > 0 || missing > 0) &&
          Object.entries({
            "Missing data before": originalMissing,
            "Missing data after": missing,
          }).map(([k, v]) => (
            <div className="line row spread" key={k}>
              {k}
              <b>{v}</b>
            </div>
          ))}
        <details>
          <summary className="cursor-pointer text-body-2-medium text-text-secondary">
            How this is calculated
          </summary>
          <small className="mt-2">
            Both schedules use the same displayed forecast and school policy.
            Manual edits appear on both sides. Unknown intervals are excluded.
            Minutes count per activity and do not measure exposure or health
            outcomes.
          </small>
        </details>
      </section>
    </>
  );
}
