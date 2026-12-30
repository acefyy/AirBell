import type { compareSchedules } from "@/lib/engine";

export function ImpactBreakdown({
  data,
  demo,
}: {
  data: ReturnType<typeof compareSchedules>["breakdown"];
  demo: boolean;
}) {
  if (!data)
    return (
      <p className="text-body-2-medium">
        Forecast gaps prevent a full comparison. Totals cover known hours only.
      </p>
    );
  const { indoors, shifted, remaining, participantMinutes, withoutSize } = data;
  return (
    <div className="flex flex-col gap-2 break-inside-avoid">
      <dl className="grid grid-cols-3 gap-2">
        {(
          [
            ["Moved indoors", indoors],
            ["Time shift", shifted],
            ["Still flagged", remaining],
          ] as const
        ).map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border border-border-button-default p-2"
          >
            <dt className="text-caption-1-medium text-text-secondary">
              {label}
            </dt>
            <dd className="text-body-medium tabular-nums">
              {value < 0 ? Math.abs(value) + " more" : value} min
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-body-2-regular">
        {participantMinutes === null ? (
          <>
            Add group sizes for {withoutSize}{" "}
            {withoutSize === 1 ? "activity" : "activities"} to estimate
            participant-minutes.
          </>
        ) : (
          <>
            <strong>
              {participantMinutes === 0
                ? "No change in"
                : Math.abs(participantMinutes).toLocaleString("en-US") +
                  (participantMinutes < 0 ? " more" : " fewer")}{" "}
              participant-minutes
            </strong>{" "}
            outdoors at or above the review threshold. Each change in flagged
            minutes is multiplied by{" "}
            {demo ? "the fictional group size" : "the scheduled group size"}.
          </>
        )}
      </p>
      <p className="text-caption-1-medium text-text-secondary">
        Schedule estimates only. Actual exposure and indoor air quality are
        unknown.
      </p>
    </div>
  );
}
