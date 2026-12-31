import { test } from "node:test";
import assert from "node:assert/strict";
import { approveDay, bestWindow, previewDay } from "../lib/day-plan";
import {
  noticeOutcomes,
  applied,
  impact,
  undo,
  conflict,
  outdatedNotice,
} from "../lib/engine";
import { seed, on, shift, type Notice } from "../lib/model";
import { example } from "../lib/forecast";
import { authorize } from "../lib/access";

const date = "2026-12-28";
test("coordinated changes share the calendar, preserve series and undo individually", () => {
  const w = seed(),
    f = example(w.school);
  const copy = structuredClone(w);
  const plan = previewDay(w, f, date);
  assert.deepEqual(w, copy);
  assert.deepEqual(
    plan.rows.map((r) => r.p.after?.start),
    ["07:30", "12:00", "14:00"],
  );
  assert.deepEqual([plan.before, plan.after], [95, 0]);
  const pe = plan.rows[1].a;
  const partial = previewDay(w, f, date, new Set([pe.id]));
  assert.equal(partial.after, 45);
  assert.equal(partial.rows[2].p.after?.start, "12:00");
  assert.equal(partial.choices.length, 2);
  approveDay(w, f, date, plan.choices);
  assert.deepEqual(impact(w, f, date).totals, [95, 0]);
  for (const event of on(w.items, date))
    assert.equal(conflict(event, w.items, w.school), "");
  assert.deepEqual(
    on(w.items, shift(date, 7)).map((a) => ({
      ...a,
      skip: a.skip.filter((d) => d !== date),
    })),
    on(copy.items, shift(date, 7)),
  );
  const notice: Notice = {
    title: "Title",
    id: "test",
    body: "Body",
    published: true,
    date,
    school: w.school.name,
    demo: true,
    decisions: w.history.map((h) => h.id),
  };
  assert.equal(outdatedNotice(notice, applied(w)), false);
  const change = w.history[0];
  change.outcome = { status: "completed", at: Date.now(), indoorChecked: true };
  assert.equal(outdatedNotice(notice, applied(w)), false);
  change.outcome.status = "cancelled";
  assert.equal(outdatedNotice(notice, applied(w)), true);
  notice.outcomes = noticeOutcomes(applied(w));
  assert.equal(outdatedNotice(notice, applied(w)), false);
  change.outcome.status = "changed";
  assert.equal(outdatedNotice(notice, applied(w)), true);
  delete change.outcome;
  assert.equal(outdatedNotice(notice, applied(w)), true);
  undo(w, w.history.find((h) => h.before.id === pe.id)!.id);
  assert.equal(outdatedNotice(notice, applied(w)), true);
  assert.deepEqual(impact(w, f, date).totals, [95, 45]);
  authorize("teacher", "approveDay");
});
test("a failed hall check recalculates the plan and is verified at approval without editing school rooms", () => {
  const w = seed();
  const f = example(w.school);
  const rooms = w.school.rooms;
  const original = previewDay(w, f, date);
  const excluded = ["Main hall"];
  const revised = previewDay(w, f, date, new Set(), excluded);
  assert.equal(revised.after, 30);
  assert.throws(() => approveDay(w, f, date, original.choices, excluded));
  assert.equal(w.history.length, 0);
  approveDay(w, f, date, revised.choices, excluded);
  assert.equal(w.school.rooms, rooms);
  assert.equal(impact(w, f, date).totals[1], 30);
  assert.ok(w.history.every((h) => !h.policy.rooms.includes("Main hall")));
});

test("high priority gets the first slot and reserved rooms cannot be assigned twice", () => {
  const w = seed(),
    f = example(w.school);
  const events = on(w.items, date);
  const recess = w.items.find((a) => a.id === events[3].id)!;
  recess.priority = "High";
  const { rows, choices } = previewDay(w, f, date);
  assert.equal(rows[0].a.id, recess.id);
  assert.equal(rows[0].p.after?.start, "12:00");
  assert.equal(rows[2].p.after?.start, "14:00");
  approveDay(w, f, date, choices);
  assert.deepEqual(impact(w, f, date).totals, [95, 0]);
  const second = seed();
  const a = on(second.items, date)[0];
  second.items.push({
    ...a,
    id: crypto.randomUUID(),
    name: "Other assembly",
    staff: "Other teacher",
  });
  const both = previewDay(second, f, date);
  assert.equal(
    both.rows.filter((r) => r.p.action === "Move indoors").length,
    1,
  );
  assert.equal(both.rows[1].p.action, "Review");
});
test("failed later decisions, stale forecasts and duplicate ids cannot partially apply a plan", () => {
  const w = seed(),
    f = example(w.school),
    copy = structuredClone(w);
  const { choices } = previewDay(w, f, date);
  assert.throws(() => approveDay(w, f, date, [choices[0], choices[0]]));
  const changed = structuredClone(f);
  changed.hours[14].aqi = 160;
  assert.throws(() => approveDay(w, changed, date, choices));
  assert.throws(() => approveDay(w, { ...f, hours: [] }, date, choices));
  assert.deepEqual(w, copy);
});
test("finder considers the full duration, calendar, restrictions and missing hours", () => {
  const w = seed(),
    f = example(w.school);
  assert.deepEqual(bestWindow(date, 45, w, f).slot, {
    start: "14:00",
    end: "14:45",
    peak: 61,
  });
  assert.equal(bestWindow(date, 65, w, f).slot, undefined);
  assert.equal(bestWindow(shift(date, 5), 30, w, f).reason, "School closed");
  assert.equal(bestWindow(date, 30, w, { ...f, hours: [] }).slot, undefined);
  assert.equal(
    bestWindow(date, 30, w, { ...f, at: 0, demo: false }).slot,
    undefined,
  );
  f.hours[14].aqi = null;
  assert.equal(bestWindow(date, 30, w, f).slot?.start, "12:00");
  w.school.restriction = "Local order";
  assert.equal(bestWindow(date, 30, w, f).slot, undefined);
  assert.equal(previewDay(w, f, date).choices.length, 0);
});
