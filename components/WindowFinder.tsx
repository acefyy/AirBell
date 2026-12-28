"use client";

import { useMemo, useState } from "react";
import { RiAddLine, RiTimeLine } from "@remixicon/react";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { Button } from "@/components/base/buttons/button";
import { day, shift, type Workspace, type Forecast } from "@/lib/model";
import { bestWindow } from "@/lib/day-plan";

type Props = {
  w: Workspace;
  f: Forecast;
  date: string;
  add: (date: string, start: string, end: string) => void;
};

export function WindowFinder({ w, f, date, add }: Props) {
  const [duration, choose] = useState(30);
  const days = useMemo(
    () =>
      Array.from({ length: 5 }, (_, i) => {
        const d = shift(date, i);
        return { date: d, ...bestWindow(d, duration, w, f) };
      }),
    [w, f, date, duration],
  );
  return (
    <section className="panel md:col-span-2 @container">
      <div className="row spread wrap">
        <div className="flex flex-col gap-1">
          <h2 className="flex gap-2 items-center">
            <RiTimeLine className="size-5 text-accent-600" aria-hidden />
            Outdoor time finder
          </h2>
          <p className="text-body-2-regular">
            Lowest peak US AQI in a free slot below {w.school.limit}. Choose a
            time to add an activity.
          </p>
        </div>
        <SegmentedControl
          aria-label="Activity duration"
          selectedKeys={[String(duration)]}
          onSelectionChange={(keys) => {
            if (keys.size) choose(Number([...keys][0]));
          }}
        >
          {[20, 30, 45, 60].map((n) => (
            <SegmentedControlItem key={n} id={String(n)}>
              {n} min
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
      <div className="grid gap-2 @min-[680px]:grid-cols-5" aria-live="polite">
        {days.map(({ date: d, slot, reason }) => {
          const label = day(d).toFormat("ccc, d LLL");
          return (
            <div
              key={d}
              className="rounded-2xl bg-background-secondary-default flex items-center justify-between gap-2 p-3 @min-[680px]:flex-col @min-[680px]:items-stretch"
            >
              <div className="flex flex-col gap-1">
                <span className="text-body-medium text-text-primary">
                  {label}
                </span>
                <span className="text-body-2-regular text-text-secondary">
                  {slot ? "Peak " + slot.peak + " AQI" : reason}
                </span>
              </div>
              {slot && (
                <Button
                  variant="secondary"
                  size="small"
                  trailingIcon={RiAddLine}
                  aria-label={"Add activity on " + label + " at " + slot.start}
                  onClick={() => add(d, slot.start, slot.end)}
                >
                  {slot.start}–{slot.end}
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
