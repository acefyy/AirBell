"use client";
import { ImpactBreakdown } from "@/components/ImpactBreakdown";
import { useMemo, useState } from "react";
import {
  RiArrowRightLine,
  RiCheckboxMultipleLine,
  RiCalendarScheduleLine,
} from "@remixicon/react";
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@/components/base/modal/modal";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Chip } from "@/components/base/badges/chip";
import { ProgressTrack } from "@/components/base/progress/progress";
import { day, type Workspace, type Forecast } from "@/lib/model";
import {
  source,
  summary,
  retainedMinutes,
  reviewThreshold,
} from "@/lib/engine";
import { previewDay } from "@/lib/day-plan";
import { cx } from "@/utils/cx";
import type { Run } from "./Forms";

export function DayPlan({
  w,
  f,
  date,
  run,
  close,
}: {
  w: Workspace;
  f: Forecast;
  date: string;
  run: Run;
  close: () => void;
}) {
  const [excluded, setExcluded] = useState(new Set<string>());
  const [excludedRooms, setExcludedRooms] = useState<string[]>([]);
  const [saving, wait] = useState(false);
  const {
    rows,
    choices,
    before,
    after,
    incomplete,
    preserved,
    missingMinutes,
    breakdown,
  } = useMemo(
    () => previewDay(w, f, date, excluded, excludedRooms),
    [w, f, date, excluded, excludedRooms],
  );
  const rooms = [
    ...new Set(rows.map(({ a }) => a.alternative).filter(Boolean)),
  ].filter((room) =>
    w.school.rooms.split(",").some((name) => name.trim() === room),
  );
  const n = choices.length;
  const all = rows.every((r) => r.included || !r.p.after);
  return (
    <Modal
      isOpen
      size="lg"
      isDismissable={!saving}
      isKeyboardDismissDisabled={saving}
      onOpenChange={(open) => {
        if (!open && !saving) close();
      }}
    >
      <ModalHeader
        title={"Day plan · " + day(date).toFormat("cccc, d LLL")}
        description="Select changes to try them together. High priority activities get the first available times."
        showCloseButton={!saving}
      />
      <ModalBody>
        <div className="flex flex-col gap-4">
          <div
            className="rounded-2xl bg-background-secondary-default p-4 flex flex-col gap-3"
            aria-live="polite"
          >
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-body-medium text-text-primary">
                Outdoor minutes at or above{" "}
                {w.school.precautionLimit
                  ? "each activity’s review threshold"
                  : w.school.limit + " US AQI"}
              </span>
              {!incomplete && before > after && (
                <Chip color="blue">{before - after} fewer min</Chip>
              )}
            </div>
            {[before, after].map((value, i) => (
              <div
                key={i}
                className="grid grid-cols-[auto_1fr_auto] gap-3 items-center text-body-2-medium tabular-nums"
              >
                <span className="w-16">{i ? "Proposed" : "Current"}</span>
                <ProgressTrack
                  size="lg"
                  className={
                    i ? "text-accent-500" : "text-foreground-icon-secondary"
                  }
                  percentage={(value / Math.max(before, 1)) * 100}
                />
                <span className="w-14 text-end">{value} min</span>
              </div>
            ))}
            <p className="text-body-2-regular">
              {preserved} activity minutes preserved by moving indoors or
              changing time. {missingMinutes} outdoor minutes without forecast
              coverage.
            </p>
            {!incomplete && (
              <ImpactBreakdown data={breakdown} demo={!!w.demo} />
            )}
            {incomplete && (
              <p>
                Partial totals only. Activities with missing coverage need
                manual review.
              </p>
            )}
          </div>
          {rooms.length > 0 && (
            <fieldset className="min-w-0 flex flex-col gap-2">
              <legend className="text-body-medium">
                Exclude rooms from this plan
              </legend>
              <p className="text-body-2-regular text-text-secondary">
                If a room fails a local check, select it to recalculate
                alternatives for this plan only.
              </p>
              <div className="flex flex-wrap gap-3 wrap-anywhere">
                {rooms.map((room) => (
                  <Checkbox
                    key={room}
                    isDisabled={saving}
                    isSelected={excludedRooms.includes(room)}
                    onChange={(checked) =>
                      setExcludedRooms(
                        checked
                          ? [...excludedRooms, room]
                          : excludedRooms.filter((name) => name !== room),
                      )
                    }
                  >
                    {room}
                  </Checkbox>
                ))}
              </div>
            </fieldset>
          )}
          <div className="flex items-center justify-between gap-2">
            <Checkbox
              isSelected={all && n > 0}
              isIndeterminate={!!n && !all}
              isDisabled={saving || !rows.some((r) => r.p.after)}
              onChange={(checked) =>
                setExcluded(new Set(checked ? [] : rows.map((r) => r.a.id)))
              }
            >
              Select all changes
            </Checkbox>
            <span className="text-body-2-medium" role="status">
              {n} selected
            </span>
          </div>
          <div className="flex flex-col gap-2">
            {rows.map(({ a, p, included }) => (
              <section
                key={a.id}
                className={cx(
                  "flex flex-col gap-2 rounded-2xl p-3 border wrap-anywhere motion-safe:transition-colors duration-150",
                  included
                    ? "border-accent-200 bg-accent-50"
                    : "border-border-button-default",
                )}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  {p.after ? (
                    <Checkbox
                      isSelected={included}
                      isDisabled={saving}
                      onChange={(checked) => {
                        const ids = new Set(excluded);
                        if (checked) ids.delete(a.id);
                        else ids.add(a.id);
                        setExcluded(ids);
                      }}
                    >
                      {a.name}
                    </Checkbox>
                  ) : (
                    <span className="text-body-medium text-text-primary">
                      {a.name}
                    </span>
                  )}
                  <span className="text-caption-1-medium">
                    {a.groupSize && a.groupSize + " participants · "}
                    {a.priority === "High" ? "High priority · " : ""}
                    {p.peak === null ? "Unknown" : "Peak " + p.peak + " AQI"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-2 gap-y-1 items-center text-body-2-regular">
                  <span>{summary(a)}</span>
                  {p.after && (
                    <>
                      <RiArrowRightLine aria-hidden className="size-4" />
                      <span className="text-body-2-medium text-text-primary">
                        {summary(p.after)}
                      </span>
                    </>
                  )}
                </div>
                {a.extraPrecautions && (
                  <div className="rounded-xl bg-background-primary-default p-3 text-body-2-regular">
                    <strong>Extra respiratory precautions</strong>
                    <p>
                      {w.demo ? "Example school policy" : "School policy"} ·
                      Review from {reviewThreshold(a, w.school)} US AQI. General
                      threshold {w.school.limit} US AQI.
                    </p>
                    {included && p.after && (
                      <p>
                        {retainedMinutes(a, p.after)} min retained ·{" "}
                        {p.after.outdoor
                          ? p.after.start
                          : p.after.room || "Indoors"}
                      </p>
                    )}
                  </div>
                )}
                <p className="text-body-2-regular">
                  <span className="text-body-2-medium text-text-primary">
                    {p.after ? p.action : "Review separately"}
                  </span>{" "}
                  · {p.reason}
                </p>
              </section>
            ))}
          </div>
          <p className="text-body-2-regular">
            {!f.demo && source(false) + " · "}
            {w.school.zone}. Only the selected occurrences will change. Other
            dates and parent notices stay as they are.
          </p>
          {n > 200 && (
            <p className="error">Choose up to 200 changes at once.</p>
          )}
        </div>
      </ModalBody>
      <ModalFooter>
        <Button variant="secondary" disabled={saving} onClick={close}>
          Cancel
        </Button>
        <Button
          leadingIcon={RiCheckboxMultipleLine}
          disabled={saving || n === 0 || n > 200}
          onClick={async () => {
            wait(true);
            if (await run({ op: "approveDay", date, choices, excludedRooms }))
              close();
            else wait(false);
          }}
        >
          {saving
            ? "Checking schedule…"
            : "Approve " + n + (n === 1 ? " change" : " changes")}
        </Button>
      </ModalFooter>
    </Modal>
  );
}

export function DayPlanButton({ open }: { open: () => void }) {
  return (
    <Button leadingIcon={RiCalendarScheduleLine} onClick={open}>
      Preview day plan
    </Button>
  );
}
