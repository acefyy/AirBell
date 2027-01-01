"use client";

import { Activity, useState } from "react";
import { RiDownload2Line } from "@remixicon/react";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { ProgressTrack } from "@/components/base/progress/progress";
import { compareSeason, type ReplayDay } from "@/lib/replay";
import { day } from "@/lib/model";
import { downloadCsv } from "@/lib/download";
import { SchoolSimulator } from "./SchoolSimulator";
import { Button } from "./ui";

const number = new Intl.NumberFormat("en-US");

export function SeasonComparison({
  days,
  inspect,
  pause,
  setPause,
}: {
  pause: boolean;
  setPause: (value: boolean) => void;
  days: ReplayDay[];
  inspect: (date: string, paused: boolean) => void;
}) {
  const [custom, setCustom] = useState(false);
  const [month, setMonth] = useState("");
  const result = compareSeason(
    days.filter((d) => d.date.startsWith(month)),
    pause,
  );
  const { original, timing, combined, expanded, covered, rows } = result;
  const strategies = [
    ["Original timetable", original],
    ["Change times only", timing],
    ["Add hall for assembly and gym for football", combined],
    ["Also allow PE in the hall", expanded],
  ] as const;
  const example =
    rows.find(
      (r) =>
        r.combined !== null && r.expanded !== null && r.combined > r.expanded,
    ) ??
    rows.find((r) => r.paused) ??
    rows[0];

  function download() {
    const csv = [
      "date_pk,simulated_pause,threshold_us_aqi,original_flagged_min,timing_only_flagged_min,standard_rooms_flagged_min,hall_for_pe_flagged_min",
      ...rows.map((r) =>
        [
          r.date,
          r.paused,
          101,
          r.original,
          r.timing,
          r.combined,
          r.expanded,
        ].join(","),
      ),
    ].join("\r\n");
    downloadCsv("AirBell-Lahore-" + (month || "2024") + ".csv", csv);
  }

  return (
    <article className="panel mb-6">
      <div className="row wrap">
        <Button
          size="small"
          aria-pressed={!custom}
          variant={custom ? "secondary" : "primary"}
          onClick={() => setCustom(false)}
        >
          Standard replay
        </Button>
        <Button
          size="small"
          aria-pressed={custom}
          variant={custom ? "primary" : "secondary"}
          onClick={() => setCustom(true)}
        >
          School simulator
        </Button>
      </div>
      {!custom && (
        <>
          <div className="row spread wrap">
            <h2>Flagged outdoor minutes</h2>
            <small>September–November 2024</small>
          </div>
          <p className="text-body-2-regular text-text-secondary">
            Each bar counts scheduled outdoor minutes at or above the school’s
            101 US AQI threshold. Shorter bars mean fewer flagged minutes.
          </p>
        </>
      )}
      <div className="grid grid-cols-2 gap-2 min-[360px]:flex min-[360px]:flex-wrap">
        {[
          ["", "Full season"],
          ["2024-09", "Sep"],
          ["2024-10", "Oct"],
          ["2024-11", "Nov"],
        ].map(([key, label]) => (
          <Button
            key={key}
            size="small"
            aria-pressed={key === month}
            variant={key === month ? "primary" : "secondary"}
            onClick={() => setMonth(key)}
          >
            {label}
          </Button>
        ))}
      </div>
      <Checkbox isSelected={pause} onChange={setPause}>
        Pause changes throughout November
      </Checkbox>
      <p className="text-body-2-regular text-text-secondary">
        This simulated restriction keeps the original timetable in the
        comparison on paused days. It does not imply schools opened or
        activities took place.
      </p>
      <Activity mode={custom ? "visible" : "hidden"}>
        <SchoolSimulator pause={pause} month={month} />
      </Activity>
      {!custom && (
        <>
          <div
            className="flex flex-col gap-4 rounded-2xl bg-background-secondary-default p-4"
            aria-live="polite"
          >
            {strategies.map(([label, value], i) => (
              <div key={label} className="grid gap-2">
                <div className="flex justify-between gap-3 text-body-2-medium">
                  <span>{label}</span>
                  <strong className="shrink-0 whitespace-nowrap tabular-nums">
                    {number.format(value)}
                  </strong>
                </div>
                <ProgressTrack
                  size="lg"
                  percentage={(100 * value) / Math.max(original, 1)}
                  className={
                    i === 0
                      ? "text-foreground-icon-secondary"
                      : "text-accent-600"
                  }
                />
              </div>
            ))}
            <p className="text-body-medium">
              {combined > expanded
                ? "Using the hall for PE would remove another " +
                  number.format(combined - expanded) +
                  " flagged minutes."
                : "Adding the hall for PE makes no difference in this scenario."}{" "}
              {number.format(expanded)} minutes would still need review.
            </p>
          </div>
          <details className="text-body-2-regular">
            <summary className="cursor-pointer text-body-medium">
              How we compared {covered} of {rows.length} weekdays
            </summary>
            <p className="mt-2">
              Four outdoor sessions total 155 minutes each weekday. Each plan
              uses the same hourly Open-Meteo / CAMS estimates, school hours and
              staff conflicts. Timing changes require a fully covered slot below
              the threshold. Indoor moves assume staff verified suitability and
              capacity. Reducing intensity earns no time reduction.
            </p>
            <p className="mt-2">
              With standard rooms, {result.remainingDays} of{" "}
              {result.flaggedDays} initially flagged days still have flagged
              time. Days with missing coverage are excluded from every total and
              have blank CSV values. These are simulated timetable changes.
              Personal exposure and health outcomes were not measured.
            </p>
          </details>
          <div className="flex flex-wrap gap-2">
            {example && (
              <Button
                variant="primary"
                onClick={() => inspect(example.date, example.paused)}
              >
                Inspect {day(example.date).toFormat("d LLL")}{" "}
                {example.paused ? "with restrictions" : "with indoor PE"}
              </Button>
            )}
            <Button leadingIcon={RiDownload2Line} onClick={download}>
              Download daily CSV
            </Button>
          </div>
        </>
      )}
    </article>
  );
}
