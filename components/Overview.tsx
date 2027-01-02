"use client";

import Image from "next/image";
import { useState } from "react";
import {
  RiAddLine,
  RiArrowRightLine,
  RiArrowRightSLine,
  RiBasketballLine,
  RiBuildingLine,
  RiCalendarLine,
  RiCheckLine,
  RiGroupLine,
  RiPencilLine,
  RiRunLine,
  RiSunLine,
  RiTimeLine,
  RiWalkLine,
} from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/base/table/table";
import { day, on, shift } from "@/lib/model";
import { previewDay } from "@/lib/day-plan";
import { measure, impact as dayImpact } from "@/lib/engine";
import { cx } from "@/utils/cx";
import { ForecastChart } from "./Forecast";
import { WindowFinder } from "./WindowFinder";
import { pending, type ScheduleProps } from "./Schedule";

const activityIcons = {
  Assembly: RiGroupLine,
  Recess: RiSunLine,
  Sports: RiBasketballLine,
  "Physical education": RiRunLine,
  Classroom: RiBuildingLine,
  Event: RiCalendarLine,
  Custom: RiCalendarLine,
};

function recommendation(
  proposal: ReturnType<typeof previewDay>["rows"][number]["p"] | undefined,
) {
  if (!proposal) return { icon: RiCheckLine, label: "Keep as planned" };
  if (!proposal.after)
    return { icon: RiArrowRightSLine, label: "Staff review needed" };
  if (!proposal.after.outdoor)
    return { icon: RiBuildingLine, label: "Move to " + proposal.after.room };
  if (proposal.action === "Reschedule")
    return { icon: RiTimeLine, label: "Move to " + proposal.after.start };
  return { icon: RiWalkLine, label: "Switch to light activity" };
}

export function Overview({
  date,
  w,
  f,
  refresh,
  review,
  edit,
  timetable,
  openPlan,
  openWeek,
  add,
  addActivity,
  printBrief,
  notify,
  impact,
}: ScheduleProps & {
  refresh: (() => void) | undefined;
  timetable: () => void;
  openPlan: () => void;
  openWeek: () => void;
  add: (date: string, start: string, end: string) => void;
  addActivity: () => void;
  printBrief: () => void;
  notify?: () => void;
  impact: () => void;
}) {
  const [view, select] = useState("Activities");
  const { approved: changes, totals, breakdown } = dayImpact(w, f, date);
  const approved = changes.length;
  const revised = new Map(changes.map((h) => [h.after!.id, h.before]));
  const activities = on(w.items, date).filter(
    (a) => a.outdoor || revised.has(a.id),
  );
  const { rows, choices, before, incomplete } = previewDay(w, f, date);
  const count = rows.length;
  const proposals = new Map(rows.map(({ a, p }) => [a.id, p]));
  const title = count
    ? count +
      (count === 1 ? " activity needs review" : " activities need review")
    : approved
      ? "All reviews complete"
      : activities.length
        ? "No pending reviews"
        : "No outdoor activities";
  const message = w.school.restriction
    ? "Check the local restriction before deciding what can go ahead."
    : incomplete
      ? "Some forecast hours are missing. Check outdoor plans with staff."
      : approved && breakdown && totals[0] > totals[1]
        ? "Planned outdoor time at or above the school limit fell from " +
          totals[0] +
          " to " +
          totals[1] +
          " minutes."
        : !activities.length
          ? "Add an activity to check it against the air quality forecast."
          : !activities.some((a) => a.outdoor)
            ? "All outdoor activities have moved indoors."
            : before
              ? before +
                (before === 1 ? " minute" : " minutes") +
                " outdoors at or above the school’s air quality limit."
              : "The forecast is below the school’s review limit for your outdoor plans.";
  const next =
    view === "Forecast"
      ? Array.from({ length: 6 }, (_, i) => shift(date, i + 1))
          .map((d) => ({ date: d, count: pending(w, f, d).length }))
          .filter((d) => d.count)
      : [];

  return (
    <>
      <section className="relative isolate overflow-hidden rounded-3xl bg-accent-50">
        <div className="pointer-events-none absolute inset-y-0 end-0 -z-10 hidden w-3/5 sm:block">
          <Image
            src="/afternoon.png"
            alt=""
            fill
            sizes="(min-width: 640px) 50vw, 0px"
            className="object-cover object-right mask-l-from-70% mask-l-to-100%"
          />
          <div className="absolute inset-0 bg-linear-to-r from-accent-50 via-accent-50/75 via-25% to-transparent to-75%" />
        </div>
        <div className="flex flex-col items-start gap-3 p-5 sm:w-3/5 sm:p-8 lg:p-9">
          <h1 className="text-title-3-semibold min-[360px]:text-title-1-semibold md:text-display-4-semibold text-text-primary">
            {title}
          </h1>
          <p className="max-w-md text-body-regular text-text-secondary">
            {message}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2 max-[370px]:w-full max-[370px]:[&>button]:w-full">
            {choices.length > 0 && (
              <Button trailingIcon={RiArrowRightLine} onClick={openPlan}>
                Preview day plan
              </Button>
            )}
            <Button
              variant="secondary"
              leadingIcon={RiCalendarLine}
              onClick={openWeek}
            >
              Plan my week
            </Button>
            {count > 0 && (
              <Button
                variant={choices.length ? "ghost" : "primary"}
                onClick={() => review(date)}
              >
                {choices.length ? "Review individually" : "Review activities"}
              </Button>
            )}
            {!count &&
              (approved ? (
                <>
                  <Button onClick={printBrief}>Print daily brief</Button>
                  {notify && (
                    <Button variant="secondary" onClick={notify}>
                      Prepare family notice
                    </Button>
                  )}
                </>
              ) : (
                <Button onClick={activities.length ? timetable : addActivity}>
                  {activities.length ? "View timetable" : "Add activity"}
                </Button>
              ))}
          </div>
        </div>
      </section>
      {approved > 0 && (
        <div
          className="flex flex-wrap items-center gap-x-3 gap-y-2 text-body-2-medium"
          role="status"
        >
          <span className="me-auto">
            {approved} {approved === 1 ? "change" : "changes"} approved for this
            day{count > 0 && <span> · {count} still to review</span>}
          </span>
          {count > 0 && (
            <>
              <Button variant="secondary" size="small" onClick={printBrief}>
                Print daily brief
              </Button>
              {notify && (
                <Button variant="secondary" size="small" onClick={notify}>
                  Prepare family notice
                </Button>
              )}
            </>
          )}
          <Button variant="ghost" size="small" onClick={impact}>
            View impact
          </Button>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl
          aria-label="Day overview"
          selectedKeys={[view]}
          onSelectionChange={(keys) => select(String([...keys][0]))}
        >
          {["Activities", "Forecast", "Find time"].map((label) => (
            <SegmentedControlItem key={label} id={label}>
              {label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        {view === "Activities" && activities.length > 0 && (
          <>
            <Button
              iconOnly
              leadingIcon={RiAddLine}
              aria-label="Add activity"
              variant="secondary"
              className="sm:hidden"
              onClick={addActivity}
            />
            <Button
              className="max-sm:hidden"
              variant="secondary"
              leadingIcon={RiAddLine}
              onClick={addActivity}
            >
              Add activity
            </Button>
          </>
        )}
      </div>
      {view === "Activities" && (
        <section className="panel @container max-sm:gap-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="@max-[285px]:text-body-medium">
              {approved ? "Updated schedule" : "Outdoor activities"}
            </h2>
            <Button
              size="small"
              variant="ghost"
              className="@max-[285px]:[&>svg]:hidden"
              trailingIcon={RiArrowRightLine}
              onClick={timetable}
            >
              Timetable
            </Button>
          </div>
          {activities.length ? (
            <Table
              aria-label={approved ? "Updated schedule" : "Outdoor schedule"}
              className="@max-[540px]:[&_thead]:sr-only"
              onRowAction={(id) => {
                const activity = activities.find((a) => a.id === id);
                if (activity) edit(activity);
              }}
            >
              <TableHeader>
                <TableColumn isRowHeader>Activity</TableColumn>
                <TableColumn className="@max-[540px]:hidden">Time</TableColumn>
                <TableColumn className="@max-[540px]:hidden">
                  {approved ? "Plan" : "Suggested plan"}
                </TableColumn>
                <TableColumn aria-label="Edit activity" />
              </TableHeader>
              <TableBody>
                {activities.map((a) => {
                  const proposal = proposals.get(a.id);
                  const { peak, risk } = measure(a, w.school, f);
                  // After a partial approval show the actual schedule. A fresh proposal
                  // may use rooms that were excluded from the previous preview.
                  const { icon: Action, label } =
                    approved && proposal
                      ? { icon: RiArrowRightSLine, label: "Awaiting review" }
                      : recommendation(proposal);
                  const Icon = activityIcons[a.type];
                  const original = revised.get(a.id);
                  const status =
                    original && !proposal
                      ? !a.outdoor
                        ? "Moved to " + (a.room || "an indoor space")
                        : original.start !== a.start
                          ? "Moved from " + original.start
                          : "Intensity reduced"
                      : !proposal &&
                          (risk || peak === null || w.school.restriction)
                        ? "Reviewed"
                        : label;
                  const time = a.start + "–" + a.end;
                  return (
                    <TableRow
                      id={a.id}
                      key={a.id}
                      textValue={a.name}
                      className="cursor-pointer hover:bg-background-secondary-default"
                    >
                      <TableCell>
                        <div className="flex items-center gap-3 whitespace-normal wrap-anywhere">
                          <span className="hidden @min-[315px]:grid size-10 shrink-0 place-items-center rounded-xl bg-background-secondary-default">
                            <Icon
                              className="size-5 text-foreground-icon-secondary"
                              aria-hidden
                            />
                          </span>
                          <div className="min-w-0 @min-[541px]:py-1">
                            <span className="text-body-medium">{a.name}</span>
                            <p className="text-body-2-regular text-text-secondary">
                              <span className="@min-[541px]:hidden">
                                {time} ·{" "}
                              </span>
                              {!a.outdoor
                                ? "Indoors"
                                : peak === null
                                  ? "Forecast unknown"
                                  : "Peak AQI " + peak}
                            </p>
                            <p
                              className={cx(
                                "@min-[541px]:hidden text-body-2-medium",
                                proposal || original
                                  ? "text-accent-600"
                                  : "text-text-secondary",
                              )}
                            >
                              {status}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="@max-[540px]:hidden">
                        <span className="tabular-nums">{time}</span>
                      </TableCell>
                      <TableCell className="@max-[540px]:hidden">
                        <span
                          className={cx(
                            "flex items-center gap-2 whitespace-normal wrap-anywhere text-body-medium",
                            proposal || original
                              ? "text-accent-600"
                              : "text-text-secondary",
                          )}
                        >
                          <Action className="size-4 shrink-0" aria-hidden />
                          {status}
                        </span>
                      </TableCell>
                      <TableCell>
                        <RiPencilLine
                          className="size-4 text-foreground-icon-tertiary"
                          aria-hidden
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <p>
              Use Find time to look for an opening below the school’s limit.
            </p>
          )}
        </section>
      )}
      {view === "Forecast" && (
        <>
          <ForecastChart f={f} date={date} s={w.school} refresh={refresh} />
          {next.length > 0 && (
            <section className="panel">
              <h2>Upcoming reviews</h2>
              {next.map((d) => (
                <Button
                  key={d.date}
                  variant="secondary"
                  trailingIcon={RiArrowRightSLine}
                  onClick={() => review(d.date)}
                >
                  {day(d.date).toFormat("ccc, d LLL")} · {d.count}{" "}
                  {d.count === 1 ? "activity" : "activities"}
                </Button>
              ))}
            </section>
          )}
        </>
      )}
      {view === "Find time" && <WindowFinder {...{ w, f, date, add }} />}
    </>
  );
}
