"use client";
import {
  RiCalendarEventLine,
  RiSunLine,
  RiTimeLine,
  RiAlarmWarningLine,
  RiArrowRightLine,
  RiArrowRightSLine,
  RiHome4Line,
  RiCalendarScheduleLine,
  RiInformationLine,
  RiWalkLine,
} from "@remixicon/react";
import { StatCards } from "@/components/application/dashboard/stat-cards";
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/base/table/table";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { ProgressBar } from "@/components/base/progress/progress";
import { day, on, shift, minutes } from "@/lib/model";
import { DayPlanButton } from "./DayPlan";
import { WindowFinder } from "./WindowFinder";
import { previewDay } from "@/lib/day-plan";
import { measure, needsReview, reviewThreshold } from "@/lib/engine";
import { tone } from "@/lib/aqi-tone";
import { cx } from "@/utils/cx";
import { ForecastChart } from "./Forecast";
import { pending, type ScheduleProps } from "./Schedule";

export function Overview({
  date,
  w,
  f,
  review,
  edit,
  timetable,
  openPlan,
  add,
}: ScheduleProps & {
  timetable: () => void;
  openPlan: () => void;
  add: (date: string, start: string, end: string) => void;
}) {
  const events = on(w.items, date);
  const outside = events.filter((a) => a.outdoor);
  const {
    rows: queue,
    choices,
    before,
    after,
    incomplete,
  } = previewDay(w, f, date);
  const next = Array.from({ length: 6 }, (_, i) => shift(date, i + 1))
    .map((d) => ({ date: d, count: pending(w, f, d).length }))
    .filter((d) => d.count);
  const duration = outside.reduce(
    (n, a) => n + minutes(a.end) - minutes(a.start),
    0,
  );
  const measurements = outside.map((a) => measure(a, w.school, f));
  const risk = before;
  const precautionActivities = events.filter((a) => a.extraPrecautions);
  return (
    <>
      <StatCards
        stats={[
          {
            icon: RiCalendarEventLine,
            label: "Scheduled activities",
            value: String(events.length),
            caption: day(date).toFormat("ccc"),
            color: "blue",
          },
          {
            icon: RiSunLine,
            label: "Outdoor time",
            value: String(duration),
            caption: "min",
            color: "neutral",
          },
          {
            icon: RiAlarmWarningLine,
            label: "At or above limit",
            value: incomplete ? "N/A" : String(risk),
            caption: incomplete ? "Unknown" : "min",
            color: risk ? "orange" : "neutral",
          },
          {
            icon: RiTimeLine,
            label: "Pending reviews",
            value: String(queue.length),
            caption: "of " + outside.length,
            color: queue.length ? "orange" : "neutral",
          },
        ]}
      />
      {precautionActivities.length > 0 && (
        <section className="panel">
          <div className="row spread wrap">
            <div>
              <h2>Activities with extra precautions</h2>
              <small>
                {w.demo ? "Example school policy" : "School policy"}
              </small>
            </div>
            <Chip color="blue">{precautionActivities.length} scheduled</Chip>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {precautionActivities.map((a) => {
              const peak = measure(a, w.school, f).peak;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => edit(a)}
                  className="flex flex-col gap-2 rounded-xl border border-separator-border p-3 text-start hover:bg-background-secondary-default"
                >
                  <strong className="text-body-medium wrap-anywhere">
                    {a.name}
                  </strong>
                  <small>
                    {a.start} to {a.end} · {minutes(a.end) - minutes(a.start)}{" "}
                    min
                  </small>
                  <div className="row wrap">
                    <Chip color={needsReview(a, w, f) ? "orange" : "neutral"}>
                      {needsReview(a, w, f)
                        ? "Needs review"
                        : a.outdoor
                          ? "No pending review"
                          : "Indoor"}
                    </Chip>
                    {a.outdoor && (
                      <span className={cx("tag", tone(peak))}>
                        {peak === null ? "Unknown AQI" : peak + " AQI"}
                      </span>
                    )}
                  </div>
                  <small>
                    Review from {reviewThreshold(a, w.school)} US AQI for
                    outdoor activities
                  </small>
                </button>
              );
            })}
          </div>
        </section>
      )}
      <div className="grid gap-4 xl:gap-5 md:grid-cols-[minmax(0,1.8fr)_minmax(18rem,1fr)]">
        <ForecastChart f={f} date={date} s={w.school} />
        <section className="panel">
          <div className="row spread">
            <h2>Review queue</h2>
            <Chip color={queue.length ? "orange" : "neutral"} variant="subtle">
              {queue.length} pending
            </Chip>
          </div>
          {outside.length > 0 && (
            <ProgressBar
              label="Share of outdoor activities flagged"
              showValueLabel={false}
              value={queue.length}
              maxValue={outside.length}
            />
          )}
          <div className="flex flex-col gap-4">
            {queue.slice(0, 3).map(({ a, p }) => {
              const Icon =
                p.action === "Move indoors"
                  ? RiHome4Line
                  : p.action === "Reschedule"
                    ? RiCalendarScheduleLine
                    : p.action === "Reduce intensity"
                      ? RiWalkLine
                      : RiInformationLine;
              return (
                <div key={a.id} className="flex items-center gap-3">
                  <span className="rounded-xl bg-background-secondary-default p-2">
                    <Icon
                      className="size-5 text-foreground-icon-secondary"
                      aria-hidden
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className="text-body-medium text-text-primary truncate"
                      title={a.name}
                    >
                      {a.name}
                    </p>
                    <p className="text-body-2-regular text-text-secondary">
                      {p.action}
                      {p.after?.room && !p.after.outdoor
                        ? " · " + p.after.room
                        : p.after?.start !== a.start && p.after
                          ? " · " + p.after.start
                          : ""}
                    </p>
                  </div>
                  <span className="text-body-2-medium tabular-nums text-text-tertiary">
                    {a.start}
                  </span>
                </div>
              );
            })}
            {queue.length > 3 && <p>+ {queue.length - 3} more to review</p>}
            {!queue.length && (
              <p>
                {outside.length
                  ? "No pending reviews for this day."
                  : "No outdoor activities scheduled."}
              </p>
            )}
          </div>
          <div className="mt-auto flex flex-col gap-2">
            {choices.length > 0 && (
              <>
                {before > after && (
                  <p className="text-body-2-medium text-accent-600">
                    {before - after} fewer flagged minutes with this plan
                  </p>
                )}
                <DayPlanButton open={openPlan} />
              </>
            )}
            <Button
              variant={choices.length ? "ghost" : "secondary"}
              trailingIcon={RiArrowRightLine}
              onClick={() => review(date)}
            >
              {queue.length ? "Review individually" : "Decision history"}
            </Button>
          </div>
        </section>
        <WindowFinder {...{ w, f, date, add }} />
        <section className="panel @container">
          <div className="row spread wrap">
            <h2>Outdoor activities</h2>
            <Button
              size="small"
              variant="ghost"
              trailingIcon={RiArrowRightLine}
              onClick={timetable}
            >
              View timetable
            </Button>
          </div>
          {outside.length ? (
            <Table
              aria-label="Outdoor schedule"
              onRowAction={(id) => {
                const a = outside.find((a) => a.id === id);
                if (a) edit(a);
              }}
            >
              <TableHeader>
                <TableColumn isRowHeader>Activity</TableColumn>
                <TableColumn className="@max-[340px]:hidden">Time</TableColumn>
                <TableColumn>Peak AQI</TableColumn>
              </TableHeader>
              <TableBody>
                {outside.map((a, i) => {
                  const { peak } = measurements[i];
                  return (
                    <TableRow
                      key={a.id}
                      id={a.id}
                      textValue={a.name}
                      className="cursor-pointer hover:bg-background-secondary-default"
                    >
                      <TableCell>
                        <span className="whitespace-normal">{a.name}</span>
                        <p className="text-caption-1-regular text-text-secondary">
                          <span className="@max-[340px]:hidden">{a.type}</span>
                          <span className="hidden @max-[340px]:inline tabular-nums">
                            {a.start}–{a.end}
                          </span>
                        </p>
                      </TableCell>
                      <TableCell className="@max-[340px]:hidden">
                        <span className="tabular-nums whitespace-nowrap">
                          {a.start}–{a.end}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={cx("tag", tone(peak))}>
                          {peak ?? "Unknown"}
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <p>No outdoor activities scheduled.</p>
          )}
        </section>
        <section className="panel">
          <h2>Upcoming reviews</h2>
          {next.length ? (
            next.map((d) => (
              <button
                key={d.date}
                className="line row spread"
                onClick={() => review(d.date)}
              >
                <span className="text-body-medium">
                  {day(d.date).toFormat("ccc, d LLL")}
                </span>
                <span className="flex items-center gap-2 text-text-secondary">
                  {d.count} {d.count === 1 ? "activity" : "activities"}
                  <RiArrowRightSLine className="size-4" aria-hidden />
                </span>
              </button>
            ))
          ) : (
            <p>None in the next six days.</p>
          )}
        </section>
      </div>
    </>
  );
}
