"use client";

import { useEffect, useMemo, useState } from "react";
import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiRefreshLine,
} from "@remixicon/react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import { Button } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { day, shift, today, type Forecast, type Workspace } from "@/lib/model";
import { source } from "@/lib/engine";
import { previewWeek } from "@/lib/week-plan";
import { DayPlan } from "./DayPlan";
import type { Run } from "./Forms";

type PlanDay = ReturnType<typeof previewWeek>["days"][number];

function status(d: PlanDay, restricted: boolean) {
  if (d.past) return "Past day";
  if (!d.teaching)
    return d.scheduled ? "Outside teaching days" : "School closed";
  if (!d.outdoor)
    return d.scheduled ? "No upcoming outdoor activities" : "No activities";
  if (restricted) return "Local restriction";
  if (d.unknown === d.outdoor) return "Forecast unavailable";
  if (d.unknown) return "Partial forecast";
  if (d.pending && !d.changes)
    return d.before + " flagged min · Staff review needed";
  if (d.covered) return d.before + " → " + d.after + " flagged min";
  return "Check schedule";
}

export function WeekPlan({
  w,
  f,
  date,
  run,
  busy,
  error,
  close,
  openDate,
}: {
  w: Workspace;
  f: Forecast;
  date: string;
  run: Run;
  busy: boolean;
  error: string;
  close: () => void;
  openDate: (date: string) => void;
}) {
  const [anchor, setAnchor] = useState(date);
  const [selected, select] = useState<string>();
  const [now, setNow] = useState(Date.now);
  const [saved, setSaved] = useState("");
  const [excludedRooms, setExcludedRooms] = useState<Record<string, string[]>>(
    {},
  );
  useEffect(() => {
    if (w.demo) return;
    const tick = () => setNow(Date.now());
    const timer = window.setInterval(tick, 15000);
    window.addEventListener("focus", tick);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", tick);
    };
  }, [w.demo]);
  const week = useMemo(
    () => previewWeek(w, f, anchor, now, excludedRooms),
    [w, f, anchor, now, excludedRooms],
  );
  const current = week.days.find((d) => d.date === selected);
  const start = day(week.monday);
  const end = start.plus({ days: 6 });
  const move = (next: string) => {
    setAnchor(next);
    setSaved("");
  };
  if (current)
    return (
      <DayPlan
        w={w}
        f={f}
        date={current.date}
        week={{
          startsAfter: current.startsAfter,
          error,
          rooms: excludedRooms[current.date] ?? [],
          approved: (rooms) => {
            setExcludedRooms((old) => ({ ...old, [current.date]: rooms }));
            setSaved(day(current.date).toFormat("cccc, d LLL") + " updated");
          },
        }}
        close={() => select(undefined)}
        run={run}
      />
    );
  return (
    <Modal
      isOpen
      size="lg"
      isDismissable={!busy}
      isKeyboardDismissDisabled={busy}
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
    >
      <ModalHeader
        title="Plan my week"
        showCloseButton={!busy}
        description={source(f.demo) + " · " + w.school.zone}
      />
      <ModalBody>
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-title-3-semibold text-text-primary">
              {start.toFormat(start.year === end.year ? "d LLL" : "d LLL yyyy")}{" "}
              – {end.toFormat("d LLL yyyy")}
            </h2>
            <div className="flex gap-1">
              <Button
                size="small"
                variant="secondary"
                iconOnly
                aria-label="Previous week"
                leadingIcon={RiArrowLeftSLine}
                onClick={() => move(shift(anchor, -7))}
              />
              <Button
                size="small"
                variant="secondary"
                onClick={() => move(today(w.school, w.demo))}
              >
                This week
              </Button>
              <Button
                size="small"
                variant="secondary"
                iconOnly
                aria-label="Next week"
                leadingIcon={RiArrowRightSLine}
                onClick={() => move(shift(anchor, 7))}
              />
            </div>
          </div>
          <div
            role="status"
            className="flex flex-col gap-1 rounded-2xl bg-background-secondary-default p-4"
          >
            {saved && (
              <strong className="text-body-medium text-accent-600">
                {saved}
              </strong>
            )}
            <strong className="text-body-medium text-text-primary">
              {week.covered
                ? week.before + " → " + week.after + " flagged outdoor minutes"
                : week.active
                  ? "Waiting for forecast coverage"
                  : "No upcoming outdoor activities"}
            </strong>
            {week.active > 0 && (
              <p className="text-body-2-regular">
                Comparing the current and proposed schedules. Forecasts cover
                all outdoor activities on {week.covered} of {week.active}{" "}
                upcoming school days with outdoor plans.
              </p>
            )}
            <p className="text-body-2-medium">
              {week.changes} proposed · {week.approved} approved this week
            </p>
          </div>
          {w.school.restriction && (
            <p className="wrap-anywhere text-body-2-medium">
              Local restriction · {w.school.restriction}
            </p>
          )}
          {week.covered < week.active && (
            <p className="text-body-2-regular">
              Days with missing forecasts are excluded from minute totals. Only
              activities with full coverage can change. Check again as the week
              approaches.
            </p>
          )}
          {error && (
            <p role="alert" className="text-text-error-primary">
              {error}
            </p>
          )}
          <div className="divide-y divide-separator-border">
            {week.days.map((d) => {
              const label = day(d.date).toFormat("ccc, d LLL");
              return (
                <div
                  key={d.date}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-body-medium text-text-primary">
                        {label}
                      </span>
                      {d.approved > 0 && (
                        <Chip color="lime">{d.approved} approved</Chip>
                      )}
                      {d.pending > 0 && (
                        <Chip color={d.unknown ? "neutral" : "orange"}>
                          {d.pending} to review
                        </Chip>
                      )}
                    </div>
                    <span className="text-body-2-regular">
                      {status(d, !!w.school.restriction)}
                    </span>
                    {!!excludedRooms[d.date]?.length && (
                      <span className="text-caption-1-regular wrap-anywhere">
                        Excluded for this preview ·{" "}
                        {excludedRooms[d.date].join(", ")}
                      </span>
                    )}
                  </div>
                  {d.changes > 0 ||
                  (d.pending > 0 && excludedRooms[d.date]?.length) ? (
                    <Button
                      size="small"
                      variant="secondary"
                      disabled={busy}
                      aria-label={"Review " + label}
                      onClick={() => {
                        setSaved("");
                        select(d.date);
                      }}
                    >
                      {d.changes
                        ? "Review " +
                          d.changes +
                          (d.changes === 1 ? " change" : " changes")
                        : "Review rooms"}
                    </Button>
                  ) : (
                    d.teaching &&
                    !d.past && (
                      <Button
                        size="small"
                        variant="ghost"
                        aria-label={"Open " + label}
                        onClick={() => openDate(d.date)}
                      >
                        Open day
                      </Button>
                    )
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-body-2-regular">
            Review and approve one day at a time. Changes apply only to that
            date. Share family notices separately.
          </p>
        </div>
      </ModalBody>
      <ModalFooter>
        {!w.demo && (
          <Button
            variant="secondary"
            leadingIcon={RiRefreshLine}
            disabled={busy}
            onClick={() => {
              setSaved("");
              void run({ op: "read", refresh: true });
            }}
          >
            Refresh forecast
          </Button>
        )}
        <Button disabled={busy} onClick={close}>
          Done
        </Button>
      </ModalFooter>
    </Modal>
  );
}
