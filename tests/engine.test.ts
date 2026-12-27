import test from "node:test";
import assert from "node:assert/strict";
import { seed, on, shift } from "../lib/model";
import {
  plan,
  measure,
  conflict,
  undo,
  decide,
  impact,
  signature,
  needsReview,
} from "../lib/engine";
import { example } from "../lib/forecast";
import { preview, template } from "../lib/csv";
import { authorize } from "../lib/access";
const w = seed(),
  s = w.school,
  f = example(s),
  date = "2026-12-28";
const [assembly, pe, , recess] = on(w.items, date);
test("partial hourly overlap, coverage and policy", () => {
  const a = { ...pe, start: "11:45", end: "12:15" };
  assert.deepEqual(measure(a, s, f), { risk: 15, peak: 109, missing: 0 });
  assert.equal(measure(a, { ...s, limit: 80 }, f).risk, 30);
  assert.equal(
    plan(a, w, { ...f, hours: f.hours.slice(0, 12) }).action,
    "Review",
  );
  assert.equal(plan(a, w, { ...f, demo: false, at: 0 }).peak, null);
  assert.equal(plan({ ...a, date: shift(date, 8) }, w, f).action, "Review");
  assert.equal(measure(a, { ...s, zone: "UTC" }, f).risk, 0);
  assert.equal(
    plan({ ...pe, start: "13:00", end: "14:00" }, w, f).action,
    "Keep",
  );
});
test("fixed times, room conflicts, lower interval, local advisory", () => {
  assert.equal(plan(assembly, w, f).action, "Move indoors");
  assert.equal(plan({ ...assembly, alternative: "" }, w, f).action, "Review");
  assert.equal(
    plan(
      assembly,
      {
        ...w,
        items: [...w.items, { ...pe, start: "07:35", room: "Main hall" }],
      },
      f,
    ).action,
    "Review",
  );
  assert.equal(plan(pe, w, f).after?.start, "12:00");
  assert.equal(
    plan(recess, { ...w, school: { ...s, close: "11:00" } }, f).action,
    "Reduce intensity",
  );
  assert.equal(
    plan(pe, { ...w, school: { ...s, restriction: "Closure" } }, f).action,
    "Review",
  );
  assert.ok(conflict({ ...pe, start: "07:50" }, w.items, s));
});
test("approval revalidates and only changes one occurrence, undo and reject", () => {
  const copy = structuredClone(w);
  const apply = (accept: boolean) =>
    decide(copy, f, assembly.id, date, accept, signature(plan(assembly, w, f)));
  assert.throws(() => decide(copy, f, assembly.id, date, true, "old"));
  apply(true);
  assert.equal(on(copy.items, date)[0].outdoor, false);
  assert.equal(on(copy.items, shift(date, 7))[0].outdoor, true);
  assert.deepEqual(copy.history[0].impact, [30, 0]);
  assert.deepEqual(impact(copy, f, date).totals, [95, 65]);
  assert.deepEqual(impact(copy, { ...f, hours: [] }, date).totals, [0, 0]);
  undo(copy, copy.history[0].id);
  assert.equal(on(copy.items, date)[0].outdoor, true);
  apply(false);
  assert.equal(copy.history[0].status, "Rejected");
  assert.equal(needsReview(assembly, copy, f), false);
  assert.equal(needsReview(assembly, copy, { ...f, at: f.at + 1 }), true);
  assert.equal(on(copy.items, date)[0].outdoor, true);
});
test("csv duplicate, time errors and role boundaries", () => {
  const p = preview(template(date), w);
  assert.equal(p.items.length, 1);
  assert.ok(preview(template(date), { ...w, items: p.items }).errors.length);
  assert.ok(preview(template(date).replace("12:30", "10:30"), w).errors.length);
  authorize("teacher", "save");
  assert.throws(() => authorize("teacher", "publish"));
  assert.throws(() => authorize("teacher", "profile"));
});
