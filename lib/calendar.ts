import { day, shift } from "./model";

export type CalendarView = "day" | "week" | "month";

export function stepCalendarDate(
  date: string,
  view: CalendarView,
  direction: -1 | 1,
) {
  if (view === "month")
    return day(date).plus({ months: direction }).toISODate()!;
  return shift(date, direction * (view === "week" ? 7 : 1));
}

export function monthWeeks(date: string) {
  const first = day(date).startOf("month");
  const last = first.endOf("month").startOf("day");
  const weeks = [];
  for (
    let monday = first.minus({ days: first.weekday - 1 });
    monday <= last;
    monday = monday.plus({ weeks: 1 })
  ) {
    weeks.push(
      Array.from({ length: 7 }, (_, index) => monday.plus({ days: index })),
    );
  }
  return weeks;
}
