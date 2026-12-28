import test from "node:test";
import assert from "node:assert/strict";
import { approveDay, previewDay } from "../lib/day-plan";
import { applied, impact, measure, needsReview, plan } from "../lib/engine";
import { familyDraft, noticeForecast } from "../lib/family-notice";
import { example } from "../lib/forecast";
import { on, profile, seed } from "../lib/model";

const date = "2026-12-28";

test("the same forecast crosses the early-years policy but stays below the school threshold", () => {
  const w = seed("early-years");
  const f = example(w.school);
  const rows = on(w.items, date);
  const young = rows.find((a) => a.earlyYears)!;
  const older = rows.find((a) => a.name === "Grade 4 outdoor play")!;
  assert.deepEqual(measure(young, w.school, f), {
    peak: 88,
    risk: 20,
    missing: 0,
  });
  assert.deepEqual(measure(older, w.school, f), {
    peak: 88,
    risk: 0,
    missing: 0,
  });
  assert.equal(needsReview(young, w, f), true);
  assert.equal(needsReview(older, w, f), false);
  assert.equal(plan(young, w, f).after?.room, "Early years room");
  assert.equal(
    profile.safeParse({ ...w.school, earlyYearsLimit: 101 }).success,
    false,
  );

  const selected = previewDay(w, f, date);
  assert.deepEqual([selected.before, selected.after], [115, 0]);
  approveDay(w, f, date, selected.choices);
  assert.deepEqual(impact(w, f, date).totals, [115, 0]);
  assert.equal(
    on(w.items, date).find((a) => a.name === older.name)?.outdoor,
    true,
  );
  const changes = applied(w);
  const draft = familyDraft(changes, date, true);
  const evidence = noticeForecast(changes);
  assert.match(draft.urdu.body, /پری اسکول.*باہر کھیلنا/u);
  assert.match(draft.urdu.body, /ابتدائی جماعت کا کمرہ/u);
  assert.ok(!draft.body.includes("Early years team"));
  assert.equal(evidence.find((e) => e.name === young.name)?.threshold, 75);
  assert.equal(evidence.find((e) => e.name === young.name)?.peak, 88);
});

test("rescheduling keeps the early-years threshold and the room-free demo keeps unresolved minutes", () => {
  const w = seed("early-years");
  const a = on(w.items, date).find((a) => a.earlyYears)!;
  const f = example(w.school);
  const fallback = plan({ ...a, alternative: "" }, w, f);
  assert.equal(fallback.after?.earlyYears, true);
  assert.equal(fallback.after?.start, "14:00");
  assert.equal(measure(fallback.after!, w.school, f).risk, 0);

  const limited = seed("no-indoor");
  const result = previewDay(limited, example(limited.school), date);
  assert.deepEqual([result.before, result.after], [95, 30]);
  assert.equal(
    result.rows.find((r) => r.a.name === "Morning assembly")?.included,
    false,
  );
});
