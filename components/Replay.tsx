"use client";
import { useMemo, useState } from "react";
import { dates, replay, archiveURL } from "@/lib/replay";
import { day } from "@/lib/model";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Select, SelectItem } from "@/components/base/select/select";
import { Button } from "./ui";
import { ProgressTrack } from "@/components/base/progress/progress";

export function Replay() {
  const [date, pick] = useState("2024-10-10"),
    [rooms, setRooms] = useState(true),
    [closed, setClosed] = useState(false);
  const result = useMemo(
    () => replay(date, rooms, closed),
    [date, rooms, closed],
  );
  return (
    <article className="panel">
      <div className="row spread wrap">
        <h2>Lahore · historical replay</h2>
        <small>Read-only simulation · 2024</small>
      </div>
      <p>
        Try the same fictional school day against three months of archived air
        quality. All times are in Pakistan local time. School review starts at
        101 US AQI.
      </p>
      <div className="row wrap">
        {[
          ["2024-09-20", "Lower AQI"],
          ["2024-10-10", "Changing conditions"],
          ["2024-11-15", "Heavy smog"],
        ].map(([id, title]) => (
          <Button
            key={id}
            size="small"
            aria-pressed={date === id}
            variant={date === id ? "primary" : "secondary"}
            onClick={() => {
              pick(id);
              setClosed(id.startsWith("2024-11"));
            }}
          >
            {title}
          </Button>
        ))}
      </div>
      <Select
        label="Replay weekday"
        selectedKey={date}
        onSelectionChange={(k) => {
          if (k) {
            pick(String(k));
            setClosed(String(k).startsWith("2024-11"));
          }
        }}
      >
        {dates.map((d) => (
          <SelectItem id={d} key={d}>
            {day(d).toFormat("ccc, d LLL yyyy")}
          </SelectItem>
        ))}
      </Select>
      <div className="row wrap">
        <Checkbox isSelected={rooms} onChange={setRooms}>
          Indoor rooms available
        </Checkbox>
        <Checkbox isSelected={closed} onChange={setClosed}>
          Simulate a local restriction
        </Checkbox>
      </div>
      <p className="text-body-2-regular">
        Smog disrupted schooling in Punjab in November. We switch on a simulated
        restriction for every November date. Actual school closures varied.
        Local orders always take priority.{" "}
        <a
          className="link"
          href="https://www.unicef.org/pakistan/media/7456/file/State-of-Children-Report%20Final%20%282%29.pdf.pdf#page=72"
        >
          Punjab context
        </a>
      </p>
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-3 rounded-2xl p-3 bg-background-secondary-default">
        {result.hours.map((h) => (
          <div className="flex flex-col gap-1" key={h.time}>
            <small>{h.time}</small>
            <strong>{h.aqi ?? "—"}</strong>
            <ProgressTrack
              className={
                (h.aqi ?? 0) >= 101
                  ? "text-accent-600"
                  : "text-foreground-icon-secondary"
              }
              percentage={Math.min(100, ((h.aqi ?? 0) / 400) * 100)}
            />
          </div>
        ))}
      </div>
      <div aria-live="polite">
        <h3>
          {result.before} → {result.after} flagged outdoor minutes
        </h3>
        <p>
          {closed
            ? "Suggestions paused. Check the local order."
            : !result.before
              ? "All four outdoor activities stay below the review threshold."
              : !result.preserved
                ? "No activity can move with these settings. Review each flagged session."
                : result.preserved +
                  " activity minutes retained by moving indoors or changing time."}
        </p>
      </div>
      {result.events.map((e) => (
        <div className="border-t border-separator-border pt-2" key={e.name}>
          <div className="row spread wrap">
            <strong>
              {e.start} · {e.name}
            </strong>
            <span>{e.peak ?? "Unknown"} US AQI</span>
          </div>
          <p>
            {e.proposal?.action ?? "Below threshold"}{" "}
            {e.proposal?.after &&
              "· " +
                (e.proposal.after.outdoor
                  ? e.proposal.after.start
                  : e.proposal.after.room)}
          </p>
        </div>
      ))}
      <small>
        Hourly estimates from{" "}
        <a className="link" href={archiveURL}>
          Open-Meteo
        </a>{" "}
        using{" "}
        <a className="link" href="https://atmosphere.copernicus.eu/">
          CAMS
        </a>{" "}
        global modelling, roughly 45 km resolution. Campus readings can differ.
        No changes are saved.
      </small>
    </article>
  );
}
