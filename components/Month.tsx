"use client";

import { useState } from "react";
import {
  RiAddLine,
  RiArrowLeftSLine,
  RiArrowRightLine,
  RiFlagLine,
  RiMapPinLine,
  RiTimeLine,
} from "@remixicon/react";
import { monthWeeks } from "@/lib/calendar";
import { measure, needsReview } from "@/lib/engine";
import { day, on, today, type Activity } from "@/lib/model";
import { tone } from "@/lib/aqi-tone";
import { cx } from "@/utils/cx";
import { Button } from "./ui";
import { Modal, ModalHeader, ModalBody } from "./base/modal/modal";
import {
  filterActivities,
  type ScheduleFilter,
  type ScheduleProps,
} from "./Schedule";

const chipLimit = 2;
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
    style: a.outdoor ? tone(peak) : "month-indoor",
    actionNeeded,
    incomplete: peak === null,
  };
}

function OccurrenceButton({
  event,
  open,
  compact = false,
  inDialog = false,
}: {
  event: Occurrence;
  open: () => void;
  compact?: boolean;
  inDialog?: boolean;
}) {
  const { a, environment, aqi, review, style, actionNeeded } = event;
  const details = a.outdoor ? `${environment}, ${aqi}, ${review}` : environment;
  return (
    <button
      type="button"
      className={cx("month-event", style, compact && "month-event-compact")}
      title={`${a.name} · ${a.start} to ${a.end} · ${a.type} · ${details}`}
      aria-label={`${a.name}, ${a.start} to ${a.end}, ${a.type}, ${details}`}
      aria-haspopup={inDialog ? undefined : "dialog"}
      onClick={open}
    >
      <strong>{a.name}</strong>
      <span className="month-event-meta">
        <span className="month-event-time">
          <time>{a.start}</time>
          {!compact && (
            <>
              {" "}
              to <time>{a.end}</time>
            </>
          )}
        </span>
        {compact ? (
          <>
            <span>{a.outdoor ? aqi : environment}</span>
            {actionNeeded && <span className="month-event-review">Review</span>}
          </>
        ) : (
          <span>· {a.type}</span>
        )}
      </span>
      {!compact && <span>{details}</span>}
    </button>
  );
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
        pending: activities.filter((a) => needsReview(a, w, f)).length,
        events: filterActivities(activities, filter, w, f).map((a) =>
          describe(a, w, f),
        ),
      };
    }),
  );
  const days = weeks.flat();
  const currentMonth = days.filter((d) => d.inMonth);
  const monthCount = currentMonth.reduce((total, d) => total + d.pending, 0);
  const selected = days.find((d) => d.value === date)!;
  const overlayDay = overlay && days.find((d) => d.value === overlay.date);
  const event =
    overlayDay && overlayDay.events.find(({ a }) => a.id === overlay?.id);
  const close = () => setOverlay(undefined);
  const noEvents =
    filter === "all"
      ? "No activities scheduled"
      : "No activities match this filter";

  return (
    <section className="month-panel" aria-labelledby="month-title">
      <header className="month-header">
        <div className="month-heading">
          <h2 id="month-title" aria-live="polite">
            {month.toFormat("LLLL yyyy")}
          </h2>
          <div className="month-location">
            <span>
              <RiMapPinLine aria-hidden /> {w.school.city}
            </span>
            <span>
              <RiTimeLine aria-hidden /> {w.school.zone}
            </span>
          </div>
        </div>
        <span className="month-summary" data-pending={monthCount > 0}>
          <RiFlagLine aria-hidden />
          {monthCount === 0
            ? "No pending reviews"
            : `${monthCount} to review this month`}
        </span>
      </header>

      {!currentMonth.some((d) => d.events.length) && (
        <p className="month-empty" role="status">
          {noEvents} this month.
        </p>
      )}

      <div role="table" aria-labelledby="month-title" className="month-table">
        <div role="row" className="month-week month-weekdays">
          {weeks[0].map(({ d }) => (
            <div
              role="columnheader"
              aria-label={d.toFormat("cccc")}
              key={d.weekday}
            >
              {d.toFormat("ccc")}
            </div>
          ))}
        </div>
        {weeks.map((week) => (
          <div role="row" className="month-week" key={week[0].value}>
            {week.map(({ d, value, inMonth, open, pending, events }) => {
              const label = d.toFormat(fullDate);
              const more = events.length - chipLimit;
              const openList = () => setOverlay({ date: value });
              return (
                <div
                  role="cell"
                  className="month-day"
                  data-adjacent={!inMonth || undefined}
                  data-selected={value === date || undefined}
                  key={value}
                >
                  <div className="month-day-header">
                    <button
                      type="button"
                      className="month-date"
                      aria-label={`Select ${label}`}
                      aria-current={value === now ? "date" : undefined}
                      aria-pressed={value === date}
                      onClick={() => select(value)}
                    >
                      {d.day}
                    </button>
                    {pending > 0 && (
                      <button
                        type="button"
                        className="month-day-review"
                        aria-label={`Review ${pending} ${pending === 1 ? "activity" : "activities"} on ${label}`}
                        title={`${pending} to review`}
                        onClick={() => review(value)}
                      >
                        <RiFlagLine aria-hidden />{" "}
                        {pending > 99 ? "99+" : pending}
                      </button>
                    )}
                    {open && (
                      <button
                        type="button"
                        className="month-add"
                        aria-label={`Add activity for ${label}`}
                        title="Add activity"
                        onClick={() => add(value)}
                      >
                        <RiAddLine aria-hidden />
                      </button>
                    )}
                  </div>
                  <div className="month-chips">
                    {events.slice(0, chipLimit).map((event) => (
                      <OccurrenceButton
                        event={event}
                        key={event.a.id}
                        compact
                        open={() => setOverlay({ date: value, id: event.a.id })}
                      />
                    ))}
                    {more > 0 && (
                      <button
                        type="button"
                        className="month-more"
                        aria-label={`+${more} more activities on ${label}`}
                        aria-haspopup="dialog"
                        onClick={openList}
                      >
                        +{more} more
                      </button>
                    )}
                  </div>
                  {events.length > 0 && (
                    <button
                      type="button"
                      className="month-compact-count"
                      aria-label={`See ${events.length} ${events.length === 1 ? "activity" : "activities"} on ${label}`}
                      aria-haspopup="dialog"
                      onClick={openList}
                    >
                      +{events.length}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="month-selection">
        <div className="month-selection-header">
          <div>
            <h3>{selected.d.toFormat("cccc, LLLL d")}</h3>
            <small>
              {selected.events.length}{" "}
              {selected.events.length === 1 ? "activity" : "activities"}
              {filter !== "all" && " shown"}
            </small>
          </div>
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
        <div className="month-selection-events">
          {selected.events.length ? (
            selected.events.map((event) => (
              <OccurrenceButton
                key={event.a.id}
                event={event}
                open={() => setOverlay({ date, id: event.a.id })}
              />
            ))
          ) : (
            <p>{noEvents} for this day.</p>
          )}
        </div>
      </div>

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
                      {f.demo ? "Simulated forecast. " : "Modeled forecast. "}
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
                <div className="month-event-list">
                  {overlayDay.events.map((event) => (
                    <OccurrenceButton
                      key={event.a.id}
                      event={event}
                      inDialog
                      open={() =>
                        setOverlay({
                          date: overlayDay.value,
                          id: event.a.id,
                          fromList: true,
                        })
                      }
                    />
                  ))}
                </div>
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
