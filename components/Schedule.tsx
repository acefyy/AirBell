"use client";
import { Sun, Building2, ArrowRight } from "lucide-react";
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
    <span className={"tag " + tone(peak)}>
      {peak === null ? "Unknown" : peak + " AQI"}
      {risk || peak === null || w.school.restriction
        ? needsReview(a, w, f)
          ? " · Review"
          : " · Reviewed"
        : ""}
    </span>
  ) : (
    <span className="muted row">
      <Building2 /> Inside
    </span>
  );
}
export function Agenda({
  w,
  f,
  date,
  edit,
  outside = false,
}: ScheduleProps & { outside?: boolean }) {
  const items = on(w.items, date).filter((a) => !outside || a.outdoor);
  return (
    <div className="panel">
      <h2>{outside ? "Outdoor activities" : "Daily agenda"}</h2>
      {!items.length && (
        <p>No {outside ? "outdoor " : ""}activities scheduled.</p>
      )}
      {items.map((a) => (
        <button className="line row spread" key={a.id} onClick={() => edit(a)}>
          <div>
            <b>{a.name}</b>
            <small>
              {a.start}–{a.end} · {a.type}
            </small>
          </div>
          <Tag {...{ a, w, f }} />
        </button>
      ))}
    </div>
  );
}
export function Week({ w, f, date, edit, review }: ScheduleProps) {
  const days = Array.from({ length: 7 }, (_, i) =>
    shift(date, 1 - day(date).weekday + i),
  ).filter((d) => w.school.days.includes(day(d).weekday));
  const times = [
    ...new Set(days.flatMap((d) => on(w.items, d).map((a) => a.start))),
  ].sort();
  const slots = times.length ? times : [clock(minutes(w.school.open))];
  return (
    <div
      className="week panel"
      style={{
        gridTemplateColumns:
          "54px repeat(" + days.length + ",minmax(115px,1fr))",
      }}
    >
      <span />
      {days.map((d) => (
        <button
          className={"day " + (d === date ? "chosen" : "")}
          key={d}
          onClick={() => review(d)}
        >
          {day(d).toFormat("ccc d")}
          <small>{pending(w, f, d).length} to review</small>
        </button>
      ))}
      {slots.map((t) => (
        <div className="contents" key={t}>
          <small>{t}</small>
          {days.map((d) => (
            <div className="cell" key={d}>
              {on(w.items, d)
                .filter((a) => a.start === t)
                .map((a) => (
                  <button
                    key={a.id}
                    className={
                      "lesson " +
                      (a.outdoor ? tone(measure(a, w.school, f).peak) : "")
                    }
                    onClick={() => edit(a)}
                  >
                    <b>{a.name}</b>
                    <small>
                      {a.start}–{a.end}
                    </small>
                    <Tag {...{ a, w, f }} />
                  </button>
                ))}
            </div>
          ))}
        </div>
      ))}
      {!times.length && (
        <p style={{ gridColumn: "1/-1" }}>No activities this week.</p>
      )}
    </div>
  );
}
export function Review({
  w,
  f,
  date,
  run,
  edit,
}: ScheduleProps & { run: Run }) {
  const list = pending(w, f, date);
  return (
    <>
      <h2>{list.length} awaiting review</h2>
      {list.map((a) => {
        const p = plan(a, w, f);
        const submit = (accept: boolean) =>
          run({ op: "decide", id: a.id, date, accept, preview: signature(p) });
        return (
          <section key={a.id} className="panel">
            <div className="row spread wrap">
              <h2 className="row">
                <Sun />
                {a.name}
              </h2>
              <Tag {...{ w, f, a }} />
            </div>
            <p>{p.reason}</p>
            <div className="comparison row wrap">
              <div>
                <small>Original · {date}</small>
                {summary(a)}
              </div>
              <ArrowRight />
              <div>
                <small>{p.action}</small>
                <b>{p.after ? summary(p.after) : "Staff decision needed"}</b>
              </div>
            </div>
            <small>
              {source(f.demo)} ·{" "}
              {p.peak === null
                ? "Incomplete coverage"
                : "Full interval modeled"}{" "}
              · {a.flexible ? "Flexible" : "Fixed time"} · {a.priority} priority
              · {a.alternative || "No indoor alternative"} ·{" "}
              {a.staff || "No staff assigned"}
            </small>
            <div className="row wrap">
              {p.after ? (
                <Button variant="primary" onClick={() => submit(true)}>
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
      <h2>Decision history</h2>
      <div className="panel">
        {!w.history.length && (
          <p>Approved and rejected plans will appear here.</p>
        )}
        {w.history.map((h) => (
          <div className="line row spread" key={h.id}>
            <div>
              <b>
                {h.before.name} ·{" "}
                <span
                  className={h.status === "Approved" ? "approved" : undefined}
                >
                  {h.status}
                </span>
              </b>
              <small>
                {h.before.date} · {h.action} · {h.reason}
              </small>
              {h.after && (
                <small>
                  {summary(h.before)} → {summary(h.after)} · At decision time{" "}
                  {h.impact[0]} → {h.impact[1]} flagged min
                </small>
              )}
            </div>
            {h.status !== "Undone" && (
              <Button onClick={() => run({ op: "undo", id: h.id })}>
                Undo
              </Button>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
export function Impact({ w, f, date }: ScheduleProps) {
  const active = w.history.filter(
    (h) => h.before.date === date && h.status !== "Undone",
  );
  const { approved, totals, missing, originalMissing } = impact(w, f, date);
  const preserved = approved
    .filter((h) => h.action !== "Reduce intensity")
    .reduce((n, h) => n + minutes(h.before.end) - minutes(h.before.start), 0);
  return (
    <section className="panel">
      <h2>Modeled schedule impact</h2>
      <p>Outdoor minutes at or above the review threshold</p>
      {totals.map((n, i) => (
        <div key={i}>
          <div className="row spread">
            <b>{i ? "After approval" : "Original"}</b>
            <b>{n} min</b>
          </div>
          <div className="bar">
            <div
              style={{
                width: (n / Math.max(1, ...totals)) * 100 + "%",
                background: i ? "var(--teal)" : "var(--muted)",
              }}
            />
          </div>
        </div>
      ))}
      <p>
        {preserved} activity minutes preserved through a move indoors or a
        change of time.
      </p>
      {Object.entries({
        Reviewed: active.length,
        Rescheduled: approved.filter((h) => h.action === "Reschedule").length,
        "Moved indoors": approved.filter((h) => h.action === "Move indoors")
          .length,
        "Missing data before": originalMissing,
        "Missing data after": missing,
      }).map(([k, v]) => (
        <div className="line row spread" key={k}>
          {k}
          <b>{v}</b>
        </div>
      ))}
      <small>
        Both schedules use the same displayed forecast and school policy. Manual
        edits appear on both sides. Unknown intervals are excluded. Minutes
        count per activity and do not measure exposure or health outcomes.
      </small>
    </section>
  );
}
