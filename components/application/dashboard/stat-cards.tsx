"use client";
import type { ComponentType } from "react";
import { Chip, type ChipColor } from "@/components/base/badges/chip";
import { cx } from "@/utils/cx";
// BoardUI plain cards with school-day context in place of sales deltas.
type IconComponent = ComponentType<{
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

type Stat = {
  icon: IconComponent;
  label: string;
  value: string;
  caption?: string;
  color: ChipColor;
};
export function StatCards({ stats }: { stats: Stat[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 sm:gap-4">
      {stats.map((stat) => (
        <PlainStatCard key={stat.label} stat={stat} />
      ))}
    </div>
  );
}
function PlainStatCard({ stat }: { stat: Stat }) {
  return (
    <section className="flex min-w-0 items-start gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-4">
      <span className="hidden xl:flex items-center rounded-xl bg-stat-card-icon-background p-1.5">
        <stat.icon
          className={cx(
            "size-5 shrink-0",
            stat.color === "orange"
              ? "text-foreground-icon-primary"
              : "text-accent-600",
          )}
          aria-hidden
        />
      </span>
      <div className="flex w-full flex-col gap-0.5">
        <p className="w-full text-body-medium text-text-secondary">
          {stat.label}
        </p>
        <div className="flex w-full flex-wrap items-center gap-2">
          <p className="text-title-2-medium whitespace-nowrap text-text-primary">
            {stat.value}
          </p>
          {stat.caption && (
            <Chip variant="subtle" color={stat.color}>
              {stat.caption}
            </Chip>
          )}
        </div>
      </div>
    </section>
  );
}
