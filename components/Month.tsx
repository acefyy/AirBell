"use client";

import { useState } from "react";
import {
  RiAddLine,
  RiArrowLeftSLine,
  RiArrowRightLine,
} from "@remixicon/react";
import { monthWeeks } from "@/lib/calendar";
import { measure, needsReview } from "@/lib/engine";
import { day, on, today, type Activity } from "@/lib/model";
import { tone } from "@/lib/aqi-tone";
import { cx } from "@/utils/cx";
import { Button } from "./ui";
import { Modal, ModalHeader, ModalBody } from "./base/modal/modal";
import {
  ActivityTable,
  filterActivities,
  type ScheduleFilter,
  type ScheduleProps,
} from "./Schedule";

import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/base/table/table";
const fullDate = "cccc, LLLL d, yyyy";

type Occurrence = {
  a: Activity;
  environment: string;
  aqi: string;
  review: string;
  style: string;
  actionNeeded: boolean;
  incomplete: boolean;
};

function describe(
  a: Activity,
  w: ScheduleProps["w"],
  f: ScheduleProps["f"],
): Occurrence {
  const { peak, risk } = measure(a, w.school, f);
  const actionNeeded = needsReview(a, w, f);
  return {
    a,
    environment: a.outdoor ? "Outdoor" : "Indoor",
    aqi: peak === null ? "Unknown AQI" : `${peak} AQI`,
    review: actionNeeded
      ? "Needs review"
      : risk || peak === null || w.school.restriction
        ? "Reviewed"
        : "Below review threshold",
    style: tone(peak),
    actionNeeded,
    incomplete: peak === null,
  };
}

type Overlay = { date: string; id?: string; fromList?: boolean };

export function Month({
  w,
  f,
  date,
  edit,
  review,
  filter,
  add,
  select,
  openDay,
}: ScheduleProps & {
  filter: ScheduleFilter;
  add: (date: string) => void;
  select: (date: string) => void;
  openDay: (date: string) => void;
}) {
  const [overlay, setOverlay] = useState<Overlay>();
  const month = day(date);
  const now = today(w.school, w.demo);
  const weeks = monthWeeks(date).map((week) =>
    week.map((d) => {
      const value = d.toISODate()!;
      const activities = on(w.items, value);
      return {
        d,
        value,
        inMonth: d.month === month.month,
        open: w.school.days.includes(d.weekday),
        events: filterActivities(activities, filter, w, f),
      };
    }),
  );
  const days = weeks.flat();
  const currentMonth = days.filter((d) => d.inMonth);
  const monthCount = currentMonth.reduce(
    (total, d) => total + d.events.filter((a) => needsReview(a, w, f)).length,
    0,
  );
  const selected = days.find((d) => d.value === date)!;
  const overlayDay = overlay && days.find((d) => d.value === overlay.date);
  const activity = overlayDay?.events.find((a) => a.id === overlay?.id);
  const event = activity && describe(activity, w, f);
  const close = () => setOverlay(undefined);
  const noEvents =
    filter === "all"
      ? "No activities scheduled"
      : "No activities match this filter";

  return (
    <section className="panel @container" aria-labelledby="month-title">
      <header className="row spread wrap">
        <h2 id="month-title" aria-live="polite">
          {month.toFormat("LLLL yyyy")}
        </h2>
        <small>{monthCount} to review this month</small>
      </header>
      {!currentMonth.some((d) => d.events.length) && (
        <p role="status">{noEvents} this month.</p>
      )}
      <Table
        aria-label={month.toFormat("LLLL yyyy")}
        className="month-calendar"
      >
        <TableHeader>
          {weeks[0].map(({ d }) => (
            <TableColumn
              key={d.weekday}
              id={d.weekday}
              isRowHeader={d.weekday === 1}
              aria-label={d.toFormat("cccc")}
            >
              {d.toFormat("ccc")}
            </TableColumn>
          ))}
        </TableHeader>
        <TableBody>
          {weeks.map((week) => (
            <TableRow
              key={week[0].value}
              id={week[0].value}
              textValue={week[0].value}
            >
              {week.map(({ d, value, inMonth, events }) => {
                const label = d.toFormat(fullDate);
                const count = events.length;
                const title =
                  count + (count === 1 ? " activity" : " activities");
                return (
                  <TableCell
                    key={value}
                    data-adjacent={!inMonth || undefined}
                    className={cx(
                      !inMonth && "text-text-tertiary",
                      date === value && "bg-accent-50",
                    )}
                  >
                    <div className="flex flex-col items-center">
                      <Button
                        size="small"
                        variant={value === date ? "primary" : "ghost"}
                        className={cx(
                          "w-8 min-w-0 px-0",
                          value !== date && "bg-transparent",
                          value !== date &&
                            (inMonth
                              ? "text-text-primary"
                              : "text-text-tertiary"),
                          value === now &&
                            value !== date &&
                            "ring-1 ring-inset ring-accent-600",
                        )}
                        aria-label={"Select " + label}
                        aria-current={value === now ? "date" : undefined}
                        aria-pressed={date === value}
                        onClick={() => select(value)}
                      >
                        {d.day}
                      </Button>
                      {count > 0 && (
                        <Button
                          size="small"
                          variant="ghost"
                          className="max-w-full min-w-0 bg-transparent px-0 text-accent-600"
                          aria-label={"See " + title + " on " + label}
                          aria-haspopup="dialog"
                          onClick={() => setOverlay({ date: value })}
                        >
                          <span className="@max-[720px]:hidden">{title}</span>
                          <span className="@[720px]:hidden">+{count}</span>
                        </Button>
                      )}
                    </div>
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="row spread wrap border-t border-separator-border pt-4">
        <h3>{selected.d.toFormat("cccc, LLLL d")}</h3>
        <div className="row wrap">
          {selected.open && (
            <Button
              size="small"
              leadingIcon={RiAddLine}
              onClick={() => add(date)}
            >
              Add for this day
            </Button>
          )}
          <Button
            size="small"
            variant="ghost"
            trailingIcon={RiArrowRightLine}
            onClick={() => openDay(date)}
          >
            Open day agenda
          </Button>
        </div>
      </div>
      {selected.events.length ? (
        <ActivityTable
          label="Selected day"
          action="View"
          items={selected.events}
          w={w}
          f={f}
          open={(a) => setOverlay({ date, id: a.id })}
        />
      ) : (
        <p>{noEvents} for this day.</p>
      )}
      {overlayDay && (
        <Modal isOpen size="md" onOpenChange={(open) => !open && close()}>
          <ModalHeader
            className="month-detail-header"
            title={event ? event.a.name : "Activities"}
            description={`${overlayDay.d.toFormat(fullDate)} · ${w.school.zone}`}
          />
          <ModalBody>
            {event ? (
              <div className="month-detail">
                {overlay?.fromList && (
                  <Button
                    size="small"
                    variant="ghost"
                    leadingIcon={RiArrowLeftSLine}
                    autoFocus
                    onClick={() => setOverlay({ date: overlayDay.value })}
                  >
                    Back to activities
                  </Button>
                )}
                <dl>
                  <div>
                    <dt>Time</dt>
                    <dd>
                      {event.a.start} to {event.a.end}
                    </dd>
                  </div>
                  <div>
                    <dt>Type</dt>
                    <dd>{event.a.type}</dd>
                  </div>
                  <div>
                    <dt>Setting</dt>
                    <dd>
                      {event.environment}
                      {event.a.extraPrecautions && " · Extra precautions"}
                    </dd>
                  </div>
                  <div>
                    <dt>Repeats</dt>
                    <dd>
                      {event.a.weekly
                        ? `Weekly on ${overlayDay.d.toFormat("cccc")}`
                        : "Once"}
                    </dd>
                  </div>
                  {event.a.room && (
                    <div>
                      <dt>Room</dt>
                      <dd>{event.a.room}</dd>
                    </div>
                  )}
                  {event.a.staff && (
                    <div>
                      <dt>Staff</dt>
                      <dd>{event.a.staff}</dd>
                    </div>
                  )}
                </dl>
                {event.a.outdoor && (
                  <div className={cx("month-air-status", event.style)}>
                    <strong>
                      {event.aqi} · {event.review}
                    </strong>
                    <p>
                      {event.incomplete
                        ? "Forecast coverage is incomplete for this activity. "
                        : "Peak hourly US AQI for this activity. "}
                      {!f.demo && "Modeled forecast. "}
                      Check local alerts before going outdoors.
                    </p>
                  </div>
                )}
                {event.a.notes && (
                  <p className="month-detail-notes">{event.a.notes}</p>
                )}
                <div className="row wrap">
                  <Button
                    variant="primary"
                    onClick={() => {
                      close();
                      edit(event.a);
                    }}
                  >
                    Edit activity
                  </Button>
                  {event.actionNeeded && (
                    <Button
                      onClick={() => {
                        close();
                        review(event.a.date);
                      }}
                    >
                      Review this day
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="month-detail">
                <ActivityTable
                  label="Activities"
                  action="View"
                  items={overlayDay.events}
                  w={w}
                  f={f}
                  open={(a) =>
                    setOverlay({
                      date: overlayDay.value,
                      id: a.id,
                      fromList: true,
                    })
                  }
                />
                <Button
                  onClick={() => {
                    close();
                    openDay(overlayDay.value);
                  }}
                >
                  Open day agenda
                </Button>
              </div>
            )}
          </ModalBody>
        </Modal>
      )}
    </section>
  );
}
