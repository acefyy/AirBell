"use client";
import { ImpactBreakdown } from "@/components/ImpactBreakdown";
import {
  RiDownload2Line,
  RiPrinterLine,
  RiArrowRightLine,
  RiBuildingLine,
  RiSunLine,
  RiMailLine,
} from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Chip } from "@/components/base/badges/chip";
import { day, type Workspace, type Forecast } from "@/lib/model";
import { briefRows, calendarFile } from "@/lib/brief";
import { impact, source, summary, reviewThreshold } from "@/lib/engine";
import { useState, useEffect, type RefObject } from "react";
import { Modal } from "./ui";
import { morningBrief } from "@/lib/digest";
import { DateTime } from "luxon";

export function DailyBrief({
  w,
  f,
  date,
  version,
  review,
  digest,
  admin = false,
  printBriefRef,
}: {
  w: Workspace;
  f: Forecast;
  date: string;
  version: number;
  admin?: boolean;
  printBriefRef: RefObject<boolean>;
  digest?: {
    enabled: boolean;
    busy: boolean;
    change: (enabled: boolean) => void;
  };
  review: (d: string) => void;
}) {
  useEffect(() => {
    if (!printBriefRef.current) return;
    printBriefRef.current = false;
    window.print();
  }, [printBriefRef]);
  const [preview, setPreview] = useState(false);
  const rows = briefRows(w, f, date);
  const approved = rows.filter((r) => r.change).length;
  const count = rows.filter((r) => r.pending).length;
  function download() {
    const file = new Blob([calendarFile(w, f, date, version)], {
      type: "text/calendar;charset=utf-8",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "AirBell-" + date + ".ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  return (
    <>
      {rows.length > 0 && (
        <div className="row spread wrap print:hidden">
          <p className="text-body-2-regular">
            Exports omit staff names and private notes.
          </p>
          <div className="row wrap">
            <Button
              variant="secondary"
              leadingIcon={RiDownload2Line}
              onClick={download}
            >
              Download calendar
            </Button>
            <Button leadingIcon={RiPrinterLine} onClick={() => window.print()}>
              Print or save PDF
            </Button>
          </div>
        </div>
      )}
      {preview && (
        <Modal title="Morning email preview" close={() => setPreview(false)}>
          <small className="text-body-2-regular">
            Subject · AirBell morning brief · {date}
          </small>
          <p className="whitespace-pre-wrap wrap-anywhere">
            {morningBrief(w, f, date, admin)}
          </p>
          <small>
            {w.demo
              ? "Preview only. Opening this does not send an email."
              : "Preview for selected day. Scheduled emails use the latest available forecast."}
          </small>
          <Button onClick={() => setPreview(false)}>Done</Button>
        </Modal>
      )}
      <article className="panel dailyBrief">
        <div className="row spread wrap">
          <div className="flex flex-col gap-1">
            <span className="text-body-2-medium text-accent-600">
              {w.school.name}
            </span>
            <h2>{day(date).toFormat("cccc, d LLLL yyyy")}</h2>
            <p className="text-body-2-regular">
              {w.school.open}–{w.school.close} · {w.school.zone}
            </p>
          </div>
          <div className="row wrap">
            <Chip color="blue">
              {approved} approved {approved === 1 ? "change" : "changes"}
            </Chip>
            <Chip color={count ? "orange" : "neutral"}>{count} pending</Chip>
          </div>
        </div>
        {approved > 0 && (
          <section className="my-4 flex flex-col gap-2">
            <h3>Flagged outdoor minutes · original vs approved</h3>
            <ImpactBreakdown
              data={impact(w, f, date).breakdown}
              demo={!!w.demo}
            />
          </section>
        )}
        {count > 0 && (
          <div className="row spread wrap bg-background-secondary-default p-3 rounded-xl">
            <p>Review flagged activities before using this timetable.</p>
            <Button
              variant="secondary"
              size="small"
              className="print:hidden"
              trailingIcon={RiArrowRightLine}
              onClick={() => review(date)}
            >
              Open review
            </Button>
          </div>
        )}
        {!rows.length && <p>No activities scheduled for this date.</p>}
        <ol>
          {rows.map(({ a, pending, air, change }) => {
            const Icon = a.outdoor ? RiSunLine : RiBuildingLine;
            return (
              <li
                key={a.id}
                className="flex flex-wrap items-start gap-3 sm:gap-5 py-4 border-t border-separator-border break-inside-avoid"
              >
                <span className="tabular-nums text-body-medium">
                  {a.start}–{a.end}
                </span>
                <div className="min-w-0 grow basis-48 flex flex-col gap-1">
                  <span className="text-body-medium">{a.name}</span>
                  <span className="text-body-2-regular flex items-center gap-1 text-text-secondary">
                    <Icon aria-hidden className="size-4 shrink-0" />
                    {air}
                    {a.room && " · " + a.room}
                    {a.outdoor && " · " + a.intensity}
                  </span>
                  {a.extraPrecautions && (
                    <span className="text-caption-1-medium text-accent-600">
                      Extra precautions · Review from{" "}
                      {reviewThreshold(a, w.school)} US AQI for outdoor
                      activities
                    </span>
                  )}
                  {change && (
                    <p className="text-body-2-regular">
                      Previously {summary(change.before)}
                    </p>
                  )}
                </div>
                <div className="row wrap">
                  {change && <Chip color="blue">{change.action}</Chip>}
                  {pending && <Chip color="orange">Review needed</Chip>}
                </div>
              </li>
            );
          })}
        </ol>
        <p className="text-caption-1-regular text-text-secondary break-inside-avoid">
          {w.demo ? "AirBell · Sample schedule" : "AirBell · " + source(false)}
          {!f.hours.length
            ? " · Unavailable"
            : !f.demo
              ? " · Retrieved " +
                DateTime.fromMillis(f.at, { zone: w.school.zone }).toFormat(
                  "d LLL HH:mm",
                )
              : ""}{" "}
          · School review threshold {w.school.limit} US AQI. Check local orders
          and current conditions before activities.
        </p>
      </article>
      <div className="panel print:hidden">
        <div className="row spread wrap">
          <div>
            <h2>Morning email</h2>
          </div>
          <Button
            variant="secondary"
            leadingIcon={RiMailLine}
            onClick={() => setPreview(true)}
          >
            Preview email
          </Button>
        </div>
        {digest && (
          <div className="print:hidden">
            <Checkbox
              isSelected={digest.enabled}
              isDisabled={digest.busy}
              onChange={digest.change}
            >
              Email me a morning brief on teaching days
            </Checkbox>
            <small>
              Sent during the hour before school opens ({w.school.zone}).
              Includes pending reviews and forecast gaps.
            </small>
          </div>
        )}
      </div>
    </>
  );
}
