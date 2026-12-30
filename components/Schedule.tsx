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
  RiSunLine,
  RiBuildingLine,
  RiArrowRightLine,
  RiCheckLine,
  RiArrowGoBackLine,
  RiCalendarCheckLine,
  RiTimeLine,
  RiHome4Line,
  RiCalendarScheduleLine,
  RiAddLine,
} from "@remixicon/react";
import { DayPlanButton } from "./DayPlan";
import { ProgressTrack } from "@/components/base/progress/progress";
import { StatCards } from "@/components/application/dashboard/stat-cards";
import { IconButton } from "@/components/base/buttons/icon-button";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { Chip } from "@/components/base/badges/chip";
import { cx } from "@/utils/cx";
import {
  day,
  on,
  shift,
  type Activity,
  type Workspace,
  type Forecast,
  minutes,
  clock,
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
import { tone } from "@/lib/aqi-tone";
import { Button } from "./ui";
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
function Tag({ a, w, f }: { a: Activity; w: Workspace; f: Forecast }) {
  const { peak, risk } = measure(a, w.school, f);
  return a.outdoor ? (
    <span className={cx("tag", tone(peak))}>
      {peak === null ? "Unknown" : peak + " AQI"}
      {risk || peak === null || w.school.restriction
        ? needsReview(a, w, f)
          ? " · Review"
          : " · Reviewed"
        : ""}
    </span>
  ) : (
    <span className="muted row">
      <RiBuildingLine className="size-4" aria-hidden /> Inside
    </span>
  );
}
export type ScheduleFilter =
  "all" | "outdoor" | "indoor" | "review" | "precautions";
const filters: Record<ScheduleFilter, string> = {
  all: "All",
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
    <SegmentedControl
      aria-label="Show activities"
      className="self-start max-w-full flex-wrap"
      selectedKeys={[filter]}
      onSelectionChange={(keys) => {
        const key = [...keys][0];
        if (key && Object.hasOwn(filters, key)) change(key as ScheduleFilter);
      }}
    >
      {Object.entries(filters).map(([id, label]) => (
        <SegmentedControlItem
          key={id}
          id={id}
          className="min-h-9 max-[380px]:px-1.5 max-[380px]:text-body-2-medium"
        >
          {label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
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
export function Agenda({
  w,
  f,
  date,
  edit,
  outside = false,
  filter = "all",
}: ScheduleProps & { outside?: boolean; filter?: ScheduleFilter }) {
  const items = filterActivities(
    on(w.items, date),
    outside ? "outdoor" : filter,
    w,
    f,
  );
  return (
    <div className="panel">
      <div className="row spread wrap">
        <h2>{outside ? "Outdoor activities" : "Daily agenda"}</h2>
        <small>{day(date).toFormat("cccc, d LLL")}</small>
      </div>
      {!items.length && (
        <p>
          {filter !== "all"
            ? "No activities match this filter."
            : "No " + (outside ? "outdoor " : "") + "activities scheduled."}
        </p>
      )}
      {items.length > 0 && (
        <Table
          aria-label="Daily agenda"
          onRowAction={(id) => {
            const a = items.find((a) => a.id === id);
            if (a) edit(a);
          }}
        >
          <TableHeader>
            <TableColumn isRowHeader>Activity</TableColumn>
            <TableColumn className="hidden md:table-cell">Time</TableColumn>
            <TableColumn>Conditions</TableColumn>
          </TableHeader>
          <TableBody>
            {items.map((a) => (
              <TableRow
                key={a.id}
                id={a.id}
                textValue={a.name}
                className="cursor-pointer hover:bg-background-secondary-default"
              >
                <TableCell>
                  <div className="flex flex-col gap-1 whitespace-normal">
                    <span className="text-body-medium">{a.name}</span>
                    <span className="text-body-2-regular text-text-secondary">
                      {a.type}
                      {a.extraPrecautions ? " · Extra precautions" : ""}
                    </span>
                    <span className="md:hidden tabular-nums">
                      {a.start}–{a.end}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell tabular-nums">
                  {a.start}–{a.end}
                </TableCell>
                <TableCell>
                  <Tag {...{ a, w, f }} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
const pixelsPerMinute = 1.9;
const minEventMinutes = 24;
type PlacedEvent = {
  a: Activity;
  lane: number;
  columns: number;
  start: number;
  end: number;
};

function placeEvents(events: Activity[]): PlacedEvent[] {
  const output: PlacedEvent[] = [];
  let group: PlacedEvent[] = [];
  let laneEnds: number[] = [];
  function finish() {
    for (const item of group)
      output.push({ ...item, columns: laneEnds.length });
    group = [];
    laneEnds = [];
  }
  for (const a of events) {
    const start = minutes(a.start),
      end = Math.max(minutes(a.end), start + minEventMinutes);
    if (group.length && laneEnds.every((t) => t <= start)) finish();
    let lane = laneEnds.findIndex((t) => t <= start);
    if (lane < 0) lane = laneEnds.length;
    laneEnds[lane] = end;
    group.push({ a, lane, columns: 1, start, end });
  }
  finish();
  return output;
}
export function Week({
  w,
  f,
  date,
  edit,
  review,
  openDay,
  add,
  filter = "all",
}: ScheduleProps & {
  openDay: (date: string) => void;
  add: (date: string) => void;
  filter?: ScheduleFilter;
}) {
  const days = Array.from({ length: 7 }, (_, i) =>
    shift(date, 1 - day(date).weekday + i),
  ).filter((d) => w.school.days.includes(day(d).weekday));
  const start = minutes(w.school.open),
    end = minutes(w.school.close);
  const times: number[] = [];
  for (let t = start; t < end; t += 60) times.push(t);
  const height = (end - start) * pixelsPerMinute;
  const columns = days.map((d) => {
    const events = filterActivities(on(w.items, d), filter, w, f);
    const placed = placeEvents(events);
    const lanes = Math.max(1, ...placed.map((event) => event.columns));
    return { d, placed, width: Math.max(156, lanes * 116) };
  });
  return (
    <section className="week panel">
      <div className="flex items-center justify-between gap-2 px-2 pb-2 flex-wrap">
        <div>
          <h2>
            {day(days[0]).toFormat(
              day(days[0]).year === day(days.at(-1)!).year
                ? "d LLL"
                : "d LLL yyyy",
            )}{" "}
            to {day(days.at(-1)!).toFormat("d LLL yyyy")}
          </h2>
          <small>Select a day to view its agenda.</small>
        </div>
        <span className="text-caption-1-regular text-text-secondary">
          {w.school.zone}
        </span>
      </div>
      <div
        className="calendarScroll"
        tabIndex={0}
        role="region"
        aria-label="Weekly timetable"
      >
        <div
          className="calendarGrid"
          style={{
            gridTemplateColumns:
              "64px " +
              columns.map((c) => "minmax(" + c.width + "px,1fr)").join(" "),
          }}
        >
          <div className="calendarTimeHeader" aria-hidden="true">
            Time
          </div>
          {days.map((d) => {
            const count = pending(w, f, d).length;
            return (
              <div
                className={cx(
                  "calendarDayHeader",
                  d === date && "calendarSelected",
                )}
                key={d}
              >
                <div className="row spread">
                  <button
                    className="calendarDayLabel"
                    onClick={() => openDay(d)}
                    aria-label={
                      "Open daily agenda for " + day(d).toFormat("cccc d LLL")
                    }
                  >
                    <small>{day(d).toFormat("ccc")}</small>
                    <strong>{day(d).day}</strong>
                  </button>
                  <IconButton
                    size="small"
                    variant="ghost"
                    icon={RiAddLine}
                    aria-label={
                      "Add activity for " + day(d).toFormat("cccc d LLL")
                    }
                    onClick={() => add(d)}
                  />
                </div>
                {count > 0 ? (
                  <button
                    className="calendarReviewLink"
                    aria-label={
                      "Review " +
                      count +
                      " activities on " +
                      day(d).toFormat("cccc d LLL")
                    }
                    onClick={() => review(d)}
                  >
                    {count} to review
                  </button>
                ) : (
                  <small>No pending reviews</small>
                )}
              </div>
            );
          })}
          <div className="calendarTimes" style={{ height: height + 44 }}>
            {times.map((t) => (
              <span key={t} style={{ top: (t - start) * pixelsPerMinute }}>
                {clock(t)}
              </span>
            ))}
            <span style={{ top: height }}>{w.school.close}</span>
          </div>
          {columns.map(({ d, placed }) => {
            return (
              <div
                className={cx(
                  "calendarColumn",
                  d === date && "calendarSelected",
                )}
                key={d}
                style={{ height: height + 44 }}
              >
                {times.map((t) => (
                  <div
                    className="calendarHour"
                    key={t}
                    style={{ top: (t - start) * pixelsPerMinute }}
                  />
                ))}
                <div className="calendarHour" style={{ top: height }} />
                {placed.map(
                  ({ a, lane, columns, start: eventStart, end: eventEnd }) => {
                    const peak = measure(a, w.school, f).peak;
                    const check = needsReview(a, w, f);
                    const status = a.outdoor
                      ? peak === null
                        ? "Unknown AQI"
                        : peak + " AQI"
                      : "Inside";
                    const top = (eventStart - start) * pixelsPerMinute;
                    const group = a.extraPrecautions
                      ? " · Extra precautions"
                      : "";
                    return (
                      <button
                        className={cx("lesson", a.outdoor && tone(peak))}
                        key={a.id}
                        title={
                          a.name +
                          " · " +
                          summary(a) +
                          " · " +
                          status +
                          (check ? " · Review needed" : "") +
                          group
                        }
                        aria-label={
                          a.name +
                          ", " +
                          a.start +
                          " to " +
                          a.end +
                          ", " +
                          status +
                          (check ? ", review needed" : "") +
                          group
                        }
                        style={{
                          top: top + 1,
                          height: (eventEnd - eventStart) * pixelsPerMinute - 3,
                          insetInlineStart:
                            "calc(" + (lane / columns) * 100 + "% + 3px)",
                          width: "calc(" + 100 / columns + "% - 6px)",
                        }}
                        onClick={() => edit(a)}
                      >
                        <strong className="calendarLessonName">{a.name}</strong>
                        <span className="calendarLessonDetail">
                          {a.start}–{a.end}
                        </span>
                        <span className="calendarLessonStatus">
                          {status}
                          {check ? " · Review" : ""}
                          {group}
                        </span>
                      </button>
                    );
                  },
                )}
                {!placed.length && (
                  <p className="calendarEmpty">
                    {filter === "all"
                      ? "No activities"
                      : "No matching activities"}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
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
  return (
    <>
      <div className="row spread wrap">
        <div className="flex items-center gap-2">
          <h2>Awaiting review</h2>
          <Chip color={list.length ? "orange" : "neutral"}>{list.length}</Chip>
        </div>
        {list.length > 1 && <DayPlanButton open={openPlan} />}
      </div>
      {list.length > 1 && (
        <p>
          Preview the day plan to check for time and room conflicts before
          approving multiple changes.
        </p>
      )}
      {list.map((a) => {
        const p = plan(a, w, f);
        const submit = (accept: boolean) =>
          run({ op: "decide", id: a.id, date, accept, preview: signature(p) });
        return (
          <section key={a.id} className="panel">
            <div className="row spread wrap">
              <h2 className="row">
                <RiSunLine className="size-5 text-accent-600" aria-hidden />
                {a.name}
              </h2>
              <Tag {...{ w, f, a }} />
            </div>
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
                <b>{p.after ? summary(p.after) : "Staff decision needed"}</b>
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
                <Button onClick={() => edit(a)}>Edit activity</Button>
              )}
              <Button onClick={() => submit(false)}>
                {p.after ? "Reject" : "Mark reviewed"}
              </Button>
            </div>
          </section>
        );
      })}
      {!list.length && (
        <p>
          No pending recommendations on this day. Check local orders before
          outdoor activities.
        </p>
      )}
      <section className="panel">
        <h2>Decision history</h2>
        {!w.history.length ? (
          <p>Approved and rejected plans will appear here.</p>
        ) : (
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
        )}
      </section>
    </>
  );
}
export function Impact({ w, f, date }: ScheduleProps) {
  const active = w.history.filter(
    (h) => h.before.date === date && h.status !== "Undone",
  );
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
      <StatCards
        stats={[
          {
            icon: RiCalendarCheckLine,
            label: "Decisions",
            value: String(active.length),
            color: "neutral",
          },
          {
            icon: RiCalendarScheduleLine,
            label: "Rescheduled",
            value: String(
              approved.filter((h) => h.action === "Reschedule").length,
            ),
            color: "blue",
          },
          {
            icon: RiHome4Line,
            label: "Moved indoors",
            value: String(
              approved.filter((h) => h.action === "Move indoors").length,
            ),
            color: "blue",
          },
          {
            icon: RiTimeLine,
            label: "Time preserved",
            value: String(preserved),
            caption: "min",
            color: "neutral",
          },
        ]}
      />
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
          <ImpactBreakdown data={breakdown} demo={!!w.demo} />
        )}
        {precautionChanges.length > 0 && (
          <div className="flex flex-col gap-3 rounded-2xl bg-accent-50 p-4">
            <h3>Extra respiratory precautions</h3>
            {precautionChanges.map(({ id, before, after, policy }) => (
              <div key={id}>
                <strong>{before.name}</strong>
                <p>
                  {summary(after!)} · {retainedMinutes(before, after!)} of{" "}
                  {minutes(before.end) - minutes(before.start)} min retained
                </p>
                <small>
                  {w.demo ? "Example school policy" : "School policy"} · Review
                  from {reviewThreshold(before, policy)} US AQI at approval
                </small>
              </div>
            ))}
          </div>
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
