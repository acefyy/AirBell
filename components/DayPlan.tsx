"use client";
import { ImpactBreakdown } from "@/components/ImpactBreakdown";
import { useMemo, useState } from "react";
import {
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
import { day, type Workspace, type Forecast } from "@/lib/model";
import { source, retainedMinutes, reviewThreshold } from "@/lib/engine";
import { previewDay } from "@/lib/day-plan";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@/components/base/table/table";
import type { Run } from "./Forms";

export function DayPlan({
  w,
  f,
  date,
  run,
  close,
  week,
  initial,
  backToChat,
  error,
}: {
  backToChat?: () => void;
  initial?: import("@/lib/copilot").Proposal;
  error?: string;
  w: Workspace;
  f: Forecast;
  date: string;
  run: Run;
  close: () => void;
  week?: {
    startsAfter: string;
    error: string;
    rooms: string[];
    approved: (rooms: string[]) => void;
  };
}) {
  const [excluded, setExcluded] = useState(new Set<string>(initial?.excluded));
  const [excludedRooms, setExcludedRooms] = useState<string[]>(
    week?.rooms ?? initial?.rooms ?? [],
  );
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
    () =>
      previewDay(
        w,
        f,
        date,
        excluded,
        excludedRooms,
        week?.startsAfter ?? initial?.startsAfter,
      ),
    [w, f, date, excluded, excludedRooms, week?.startsAfter, initial],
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
        if (!open && !saving) (backToChat ?? close)();
      }}
    >
      <ModalHeader
        title={"Day plan · " + day(date).toFormat("cccc, d LLL")}
        description="Choose which changes to approve. Times update as you select activities."
        showCloseButton={!saving}
      />
      <ModalBody>
        <div className="flex flex-col gap-4">
          <div
            className="rounded-2xl bg-background-secondary-default p-4 text-body-2-regular"
            aria-live="polite"
          >
            {incomplete ? (
              <p>
                {missingMinutes} outdoor minutes have no forecast. Review these
                activities manually.
              </p>
            ) : (
              <>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <strong className="text-body-medium">
                    Outdoor time at or above the limit
                  </strong>
                  {before > after && (
                    <Chip color="blue">{before - after} fewer min</Chip>
                  )}
                </div>
                <p className="mt-1">
                  {before} min on the timetable · {after} min with these changes
                </p>
              </>
            )}
          </div>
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
          <div className="@container min-w-0">
            <Table size="sm" aria-label="Proposed changes">
              <TableHeader>
                <TableColumn isRowHeader>Activity</TableColumn>
                <TableColumn className="@max-[480px]:hidden">
                  Proposed change
                </TableColumn>
              </TableHeader>
              <TableBody>
                {rows.map(({ a, p, included }) => (
                  <TableRow
                    key={a.id}
                    id={a.id}
                    textValue={a.name}
                    className="@max-[480px]:flex @max-[480px]:flex-col"
                  >
                    <TableCell className="@[480px]:w-2/5">
                      <div className="flex flex-wrap items-center justify-between gap-2 wrap-anywhere @[480px]:flex-col @[480px]:items-start">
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
                        <span className="text-caption-1-medium text-text-secondary">
                          {p.peak === null
                            ? "Forecast unknown"
                            : "Peak AQI " + p.peak}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1 wrap-anywhere py-1">
                        <p className="text-body-2-regular">
                          {p.after && p.action === "Reschedule" ? (
                            <>
                              Move from {a.start} to{" "}
                              <strong>
                                {p.after.start}–{p.after.end}
                              </strong>
                            </>
                          ) : (
                            <>
                              {a.start}–{a.end}
                              {p.after && (
                                <strong>
                                  {p.after.outdoor
                                    ? " · Switch to light activity"
                                    : " · Move to " + p.after.room}
                                </strong>
                              )}
                            </>
                          )}
                        </p>
                        {a.extraPrecautions && (
                          <div className="text-body-2-regular text-text-secondary">
                            <strong>Extra respiratory precautions</strong>
                            <p>
                              {w.demo
                                ? "Example school policy"
                                : "School policy"}{" "}
                              · Review from {reviewThreshold(a, w.school)} US
                              AQI. General threshold {w.school.limit} US AQI.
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
                        {p.after ? (
                          <>
                            <details className="text-body-2-regular text-text-secondary">
                              <summary className="cursor-pointer text-body-2-medium">
                                Why this change?
                              </summary>
                              <p className="mt-1">{p.reason}</p>
                            </details>
                          </>
                        ) : (
                          <p className="text-body-2-regular">{p.reason}</p>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {rows.some(
            ({ included, p }) => included && p.after && !p.after.outdoor,
          ) && (
            <p className="text-body-2-regular">
              Check indoor air and room suitability before moving activities
              indoors.
            </p>
          )}
          {rooms.length > 0 && (
            <fieldset className="min-w-0 flex flex-col gap-2">
              <legend className="text-body-medium">
                Exclude rooms from this plan
              </legend>
              <p className="text-body-2-regular text-text-secondary">
                Select any room you can’t use. We’ll check for another option.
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
          {!incomplete && (
            <details className="text-body-2-regular text-text-secondary">
              <summary className="cursor-pointer text-body-2-medium">
                How the minutes are calculated
              </summary>
              <div className="mt-3 flex flex-col gap-3">
                <p>
                  {preserved} activity minutes preserved by moving indoors or
                  changing time.
                </p>
                <ImpactBreakdown data={breakdown} demo={!!w.demo} />
              </div>
            </details>
          )}
          <p className="text-body-2-regular text-text-secondary">
            {!f.demo && source(false) + " · "}
            {w.school.zone}. Approval changes this date only. Share family
            notices separately.
          </p>
          {n > 200 && (
            <p className="error">Choose up to 200 changes at once.</p>
          )}
        </div>
      </ModalBody>
      {(week?.error || error) && (
        <p
          role="alert"
          className="px-4 text-body-2-medium text-text-error-primary"
        >
          {week?.error || error}
        </p>
      )}
      <ModalFooter>
        <Button
          variant="secondary"
          disabled={saving}
          onClick={backToChat ?? close}
        >
          {backToChat ? "Back to chat" : week ? "Back to week" : "Cancel"}
        </Button>
        <Button
          leadingIcon={RiCheckboxMultipleLine}
          disabled={saving || n === 0 || n > 200}
          onClick={async () => {
            wait(true);
            if (await run({ op: "approveDay", date, choices, excludedRooms })) {
              week?.approved(excludedRooms);
              close();
            } else wait(false);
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
