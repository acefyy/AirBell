"use client";
import { RiPrinterLine } from "@remixicon/react";
import { day, today, type Workspace } from "@/lib/model";
import { followUps, historyWeeks, readinessTasks } from "@/lib/prevention";
import { Button } from "./ui";

export function PreventionSummary({
  w,
  date,
  go,
  busy,
  dirty,
}: {
  w: Workspace;
  date: string;
  go: (value: string) => void;
  busy: boolean;
  dirty: boolean;
}) {
  const records = w.prevention ?? [];
  const saved = records.find((r) => r.date === date);
  const through = today(w.school, w.demo);
  const open = followUps(records, through);
  const weeks = historyWeeks(records, date);
  return (
    <>
      <section className="panel">
        <div className="row spread wrap">
          <h2>Follow-up reminders</h2>
          <Button
            size="small"
            leadingIcon={RiPrinterLine}
            disabled={busy || dirty}
            onClick={() => window.print()}
          >
            Print prevention summary
          </Button>
        </div>
        {dirty && (
          <small>
            Save your changes before printing or opening another reminder.
          </small>
        )}
        <p className="text-body-2-regular">
          {open.length
            ? open.length +
              " open through " +
              day(through).toFormat("d LLL yyyy") +
              ". Oldest first."
            : "No open reminders through " +
              day(through).toFormat("d LLL yyyy") +
              "."}{" "}
          Staff must contact the assigned person directly.
        </p>
        {open.map((item) => (
          <div
            key={item.date}
            className="row spread wrap border-t border-separator-border pt-3"
          >
            <div className="flex flex-col gap-1">
              <strong>
                {day(item.date).toFormat("ccc, d LLL yyyy")} · {item.owner}
              </strong>
              <small>{item.task}</small>
            </div>
            {item.date === date ? (
              <span className="text-body-2-medium">Viewing this day</span>
            ) : (
              <Button
                size="small"
                disabled={busy || dirty}
                aria-label={"Review follow-up " + item.date}
                onClick={() => {
                  go(item.date);
                  window.scrollTo(0, 0);
                }}
              >
                Review day
              </Button>
            )}
          </div>
        ))}
      </section>
      <article className="preventionPrint hidden">
        <h1>Prevention summary</h1>
        <p>
          {w.school.name} · {day(date).toFormat("cccc, d LLL yyyy")} ·{" "}
          {w.demo ? "Fictional demo" : "Staff only"}
        </p>
        <h2>Saved readiness check</h2>
        {readinessTasks.map(([key, label]) => (
          <p key={key}>
            {saved?.[key] ? "✓" : "□"} {label}
          </p>
        ))}
        {saved ? (
          <>
            <p>
              Observation ·{" "}
              {saved.observation === "reported"
                ? (saved.incidents ?? "Count unknown") + " · Symptoms reported"
                : saved.observation === "none"
                  ? "No reports"
                  : "Unchecked"}
            </p>
            <p>
              {saved.action ?? "No action recorded"} ·{" "}
              {saved.implemented ? "Carried out" : "Completion unconfirmed"} ·{" "}
              {saved.review ?? "No review recorded"}
            </p>
          </>
        ) : (
          <p>No saved check for this date.</p>
        )}
        <h2>Four weeks ending {day(date).toFormat("d LLL")}</h2>
        {weeks.map((week) => (
          <p key={week.end}>
            {day(week.start).toFormat("d LLL")} –{" "}
            {day(week.end).toFormat("d LLL")} ·{" "}
            {week.checked
              ? week.reportedDays +
                " of " +
                week.checked +
                " checked days with reports"
              : "No checks"}{" "}
            · {week.done} of {week.planned} actions completed
          </p>
        ))}
        <p>
          Missing days are excluded. Reports may repeat and cannot establish a
          diagnosis, outbreak or cause. Attendance and reporting practices can
          change the trend.
        </p>
        <h2>Open follow-ups through {day(through).toFormat("d LLL yyyy")}</h2>
        {!open.length && <p>No open reminders.</p>}
        {open.map((item) => (
          <p key={item.date}>
            {item.date} · {item.owner} · {item.task}
          </p>
        ))}
      </article>
    </>
  );
}
