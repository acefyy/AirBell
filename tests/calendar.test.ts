import assert from "node:assert/strict";
import test from "node:test";
import { monthWeeks, stepCalendarDate } from "../lib/calendar";

test("month weeks include complete Monday-to-Sunday rows and adjacent dates", () => {
  for (const [date, count, first, last] of [
    ["2027-02-12", 4, "2027-02-01", "2027-02-28"],
    ["2026-12-28", 5, "2026-11-30", "2027-01-03"],
    ["2027-01-04", 5, "2026-12-28", "2027-01-31"],
    ["2027-05-15", 6, "2027-04-26", "2027-06-06"],
  ] as const) {
    const weeks = monthWeeks(date);
    assert.equal(weeks.length, count);
    assert.equal(weeks[0][0].toISODate(), first);
    assert.equal(weeks.at(-1)?.[6].toISODate(), last);
    assert.deepEqual(
      weeks.flat().map((d) => d.weekday),
      Array.from({ length: count * 7 }, (_, i) => (i % 7) + 1),
    );
  }
});

test("date navigation uses calendar months, seven days, or one day", () => {
  assert.equal(stepCalendarDate("2028-01-31", "month", 1), "2028-02-29");
  assert.equal(stepCalendarDate("2027-03-31", "month", -1), "2027-02-28");
  assert.equal(stepCalendarDate("2026-12-28", "month", 1), "2027-01-28");
  assert.equal(stepCalendarDate("2027-01-28", "month", -1), "2026-12-28");
  assert.equal(stepCalendarDate("2026-12-28", "week", 1), "2027-01-04");
  assert.equal(stepCalendarDate("2027-01-01", "day", -1), "2026-12-31");
});
