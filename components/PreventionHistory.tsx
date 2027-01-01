import { ProgressTrack } from "@/components/base/progress/progress";
import { historyWeeks } from "@/lib/prevention";
import { day, type PreventionRecord } from "@/lib/model";
import { Button } from "./ui";

export function PreventionHistory({
  records,
  date,
  go,
  demo,
}: {
  records: PreventionRecord[];
  date: string;
  go: (date: string) => void;
  demo: boolean;
}) {
  const weeks = historyWeeks(records, date);
  return (
    <section className="panel">
      <h2>Four weeks of observations</h2>
      <p>
        {demo ? "Fictional school data. " : ""}Compare report counts with the
        school-hours forecast peak saved at the first covered check. This cannot
        establish a cause or diagnose illness.
      </p>
      <div className="grid gap-3 rounded-2xl bg-background-secondary-default p-4">
        <h3 className="text-body-medium">
          Days with reports among checked days
        </h3>
        {[...weeks].reverse().map((w) => (
          <div className="grid gap-1" key={w.end}>
            <div className="row spread wrap text-body-2-regular">
              <span>
                {day(w.start).toFormat("d LLL")} –{" "}
                {day(w.end).toFormat("d LLL")}
              </span>
              <strong>
                {w.checked
                  ? w.reportedDays + " of " + w.checked + " checked"
                  : "No checks"}
              </strong>
            </div>
            {w.checked > 0 && (
              <ProgressTrack
                size="lg"
                className="text-accent-600"
                percentage={(100 * w.reportedDays) / w.checked}
              />
            )}
          </div>
        ))}
        <small>
          Unchecked days are excluded. Changes in attendance or how often staff
          check can affect these comparisons.
        </small>
      </div>
      {weeks.map((w) => (
        <details
          key={w.start}
          open={w.end === date}
          className="rounded-2xl bg-background-secondary-default p-4"
        >
          <summary className="cursor-pointer text-body-medium">
            {day(w.start).toFormat("d LLL")} – {day(w.end).toFormat("d LLL")} ·{" "}
            {w.checked} days checked ·{" "}
            {w.reports === null
              ? "No counts"
              : w.reports + " reports across " + w.counted + " days"}
          </summary>
          <div className="mt-3 flex flex-col gap-3">
            <p>
              {w.rate === null
                ? "Attendance comparison unavailable"
                : w.rate.toFixed(2) +
                  " reports per 100 attendance-days across " +
                  w.paired +
                  " days"}{" "}
              · {w.done} of {w.planned} actions completed
            </p>
            {w.rows.map((r) => (
              <div
                key={r.date}
                className="border-t border-separator-border pt-2"
              >
                <div className="row spread wrap">
                  <Button size="small" onClick={() => go(r.date)}>
                    {day(r.date).toFormat("ccc, d LLL")}
                  </Button>
                  <strong>
                    {r.observation === "unknown"
                      ? "Unchecked"
                      : r.observation === "none"
                        ? "0 reports"
                        : r.incidents === undefined
                          ? "Count unknown"
                          : r.incidents + " reports"}
                  </strong>
                  <span>
                    {r.peak === undefined ? "AQI unknown" : r.peak + " US AQI"}
                  </span>
                </div>
                <small>
                  {r.owner ?? "School team"} · {r.action ?? "No action logged"}{" "}
                  · {r.review ?? "Review unspecified"}
                </small>
              </div>
            ))}
          </div>
        </details>
      ))}
      <small>
        Only days with both attendance and a known report count enter the rate.
        Repeat reports can count more than once. Missing days are excluded. A
        report count is not a count of individual students.
      </small>
    </section>
  );
}
