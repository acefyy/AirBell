import test from "node:test";
import assert from "node:assert/strict";
import { seed, on, type Notice } from "../lib/model";
import {
  decide,
  plan,
  signature,
  applied,
  impact,
  undo,
  measure,
  needsReview,
  outdatedNotice,
} from "../lib/engine";
import { example } from "../lib/forecast";
const date = "2026-12-28";

test("repeated approvals keep the first occurrence as the baseline", () => {
  const w = seed(),
    f = example(w.school);
  const pe = on(w.items, date).find((a) => a.name === "Grade 6 PE")!;
  decide(w, f, pe.id, date, true, signature(plan(pe, w, f)));
  const first = w.history[0];
  const next = structuredClone(f);
  next.at += 1;
  next.hours[12].aqi = 165;
  const moved = first.after!;
  assert.equal(plan(moved, w, next).action, "Reschedule");
  decide(w, next, moved.id, date, true, signature(plan(moved, w, next)));
  const [current] = applied(w);
  assert.equal(current.before.start, pe.start);
  assert.equal(current.original.id, pe.id);
  assert.equal(current.after?.start, "14:00");
  assert.deepEqual(impact(w, next, date).totals, [95, 50]);
  undo(w, current.id);
  assert.equal(applied(w)[0].before.start, pe.start);
});

test("a notice becomes outdated after another approval for its day", () => {
  const w = seed(),
    f = example(w.school);
  const [a, b] = on(w.items, date);
  decide(w, f, a.id, date, true, signature(plan(a, w, f)));
  const notice: Notice = {
    id: crypto.randomUUID(),
    title: "Update",
    body: "Assembly indoors",
    school: w.school.name,
    date,
    published: true,
    demo: true,
    decisions: [w.history[0].id],
  };
  assert.equal(outdatedNotice(notice, applied(w)), false);
  decide(w, f, b.id, date, true, signature(plan(b, w, f)));
  assert.equal(outdatedNotice(notice, applied(w)), true);
});

test("an edited staff assignment prompts another review", () => {
  const w = seed(),
    f = example(w.school);
  const a = on(w.items, date)[0];
  decide(w, f, a.id, date, false, signature(plan(a, w, f)));
  assert.equal(needsReview(a, w, f), false);
  assert.equal(needsReview({ ...a, staff: "New supervisor" }, w, f), true);
});

test("ambiguous and nonexistent local times never appear clear", () => {
  const w = seed(),
    f = example(w.school);
  const school = { ...w.school, zone: "America/New_York" };
  for (const a of [
    { date: "2026-11-01", start: "01:30", end: "02:30", outdoor: true },
    { date: "2026-03-08", start: "02:00", end: "03:00", outdoor: true },
  ]) {
    assert.deepEqual(measure(a, school, f), {
      risk: 0,
      peak: null,
      missing: 60,
    });
  }
});
