import test from "node:test";
import assert from "node:assert/strict";
import { seed, shift } from "../lib/model";
import { example } from "../lib/forecast";
import { approveDay, previewDay } from "../lib/day-plan";
import { undo } from "../lib/engine";
import { previewWeek } from "../lib/week-plan";
const date = "2026-12-28";

test("week plans cross New Year without changing recurring activities or other days", () => {
  const w = seed(),
    f = example(w.school);
  const original = structuredClone(w);
  const plan = previewWeek(w, f, "2027-01-03");
  assert.deepEqual(w, original);
  assert.equal(plan.monday, date);
  assert.equal(plan.days.length, 7);
  assert.equal(plan.covered, 5);
  assert.equal(plan.active, 5);
  assert.deepEqual([plan.changes, plan.before, plan.after], [13, 435, 0]);
  const tuesday = shift(date, 1);
  approveDay(w, f, tuesday, previewDay(w, f, tuesday).choices);
  const second = previewWeek(w, f, date);
  assert.deepEqual(second.days[0], plan.days[0]);
  assert.equal(second.days[1].approved, 3);
  assert.equal(second.days[1].changes, 0);
  assert.equal(second.before, 340);
  assert.equal(second.changes, 10);
  assert.equal(previewWeek(w, f, shift(date, 7)).approved, 0);
  undo(w, w.history[0].id);
  const revised = previewWeek(w, f, date);
  assert.equal(revised.approved, 2);
  assert.equal(revised.changes, 11);
});
test("unavailable forecasts do not contribute zero-risk days or approvals", () => {
  const w = seed(),
    f = example(w.school);
  const next = previewWeek(w, f, shift(date, 7));
  assert.equal(next.covered, 0);
  assert.equal(next.changes, 0);
  assert.equal(next.days[0].before, null);
  assert.equal(next.days[0].unknown, 4);
  const partial = previewWeek(
    w,
    { ...f, hours: f.hours.filter((_, i) => i !== 7) },
    date,
  );
  assert.equal(partial.covered, 4);
  assert.equal(partial.before, 340);
  assert.equal(partial.days[0].unknown, 1);
  assert.equal(partial.days[0].changes, 2);
  const stale = previewWeek(w, { ...f, demo: false, at: 0 }, date);
  assert.equal(stale.changes, 0);
  assert.equal(stale.covered, 0);
});
test("weekly plans respect local restrictions, teaching days and room closures", () => {
  const w = seed(),
    f = example(w.school);
  w.school.roomLimits = [{ room: "Main hall", blockedWeekdays: [2] }];
  w.school.days = [1, 2, 3, 4];
  const plan = previewWeek(w, f, date);
  assert.equal(plan.days[0].after, 0);
  assert.equal(plan.days[1].after, 30);
  assert.equal(plan.days[4].changes, 0);
  w.school.restriction = "Pause";
  const blocked = previewWeek(w, f, date);
  assert.equal(blocked.changes, 0);
  assert.equal(blocked.before, blocked.after);
});
test("the school clock excludes yesterday and started sessions, even on a different local date", () => {
  const w = seed(),
    f = example(w.school);
  w.demo = false;
  const now = Date.parse("2026-12-29T03:20:00Z");
  const plan = previewWeek(w, f, date, now);
  assert.equal(plan.days[0].past, true);
  assert.equal(plan.days[1].startsAfter, "08:20");
  assert.equal(plan.days[1].before, 20);
  assert.equal(plan.days[1].changes, 1);
  assert.equal(plan.days[2].changes, 3);
  w.school.zone = "America/Los_Angeles";
  assert.equal(previewWeek(w, f, date, now).days[0].startsAfter, "19:20");
});
