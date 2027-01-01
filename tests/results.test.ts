import { lessonScore, lessons } from "../lib/lessons";
import { historyWeeks } from "../lib/prevention";
import { preventionRecord } from "../lib/model";
import test from "node:test";
import assert from "node:assert/strict";
import { replay, seasonReplay, compareSeason } from "../lib/replay";
import { impactCsv, periodResults, recordOutcome } from "../lib/results";
import { previewDay, approveDay } from "../lib/day-plan";
import { seed, on } from "../lib/model";
import { example } from "../lib/forecast";
import { conflict, freeSlots, undo } from "../lib/engine";
const date = "2026-12-28";

test("Lahore replay separates restrictions, room availability and real archive conditions", () => {
  assert.equal(replay("2024-09-20", true, false).before, 0);
  const changing = replay("2024-10-10", true, false);
  assert.equal(changing.hours.length, 8);
  assert.ok(changing.before > changing.after);
  const blocked = replay("2024-11-15", true, true);
  assert.equal(blocked.before, 155);
  assert.equal(blocked.after, 155);
  assert.equal(blocked.choices.length, 0);
  assert.ok(
    replay("2024-11-15", true, false).after <
      replay("2024-11-15", false, false).after,
  );
  assert.throws(() => replay("2024-12-01", true, false));
});

test("season totals reconcile daily scenarios, paused days and incomplete coverage", () => {
  const days = seasonReplay();
  const active = compareSeason(days, false);
  const paused = compareSeason(days, true);
  assert.equal(days.length, 65);
  assert.equal(active.covered, 65);
  assert.deepEqual(
    [active.original, active.timing, active.combined, active.expanded],
    [9845, 9825, 4095, 1260],
  );
  assert.deepEqual(
    [paused.original, paused.timing, paused.combined, paused.expanded],
    [9845, 9825, 5985, 4095],
  );
  for (const row of paused.rows.filter((row) => row.paused)) {
    assert.equal(row.expanded, row.original);
    assert.equal(row.combined, row.original);
    assert.equal(row.timing, row.original);
  }
  const missing = compareSeason(
    [
      {
        ...days[0],
        original: null,
        timing: null,
        combined: null,
        expanded: null,
      },
    ],
    false,
  );
  assert.equal(missing.covered, 0);
  assert.equal(missing.original, 0);
});

test("overlaps require distinct assigned classes and staff with no shared resources", () => {
  const w = seed(),
    f = example(w.school);
  const [a, b] = on(w.items, date);
  Object.assign(a, { staff: "Lee", cohort: "6A", room: "Field" });
  Object.assign(b, {
    staff: "Ali",
    cohort: "6B",
    room: "Court",
    start: "12:00",
    end: "13:00",
  });
  w.items = [a, b];
  const first = () => freeSlots(date, 30, w, f, a).next().value?.start;
  assert.equal(first(), "12:00");
  b.cohort = "6a";
  assert.equal(first(), "13:00");
  assert.ok(
    conflict({ ...a, start: "12:00", end: "12:30" }, w.items, w.school),
  );
  b.cohort = "6B";
  b.room = "field";
  assert.equal(first(), "13:00");
  b.room = "Court";
  b.staff = "";
  assert.equal(first(), "13:00");
});

test("period results use saved snapshots and distinguish completion, cancellation and undo", () => {
  const w = seed(),
    f = example(w.school);
  approveDay(w, f, date, previewDay(w, f, date).choices);
  const read = () => periodResults(w, { ...f, hours: [] }, date, "week");
  const h = w.history.find((h) => h.action === "Move indoors")!;
  const input = { id: h.id, status: "completed" as const, indoorChecked: true };
  assert.throws(() => recordOutcome(w, { ...input, indoorChecked: false }));
  assert.throws(() => recordOutcome({ ...w, demo: false }, input, 0));
  recordOutcome(w, input);
  assert.equal(read().completed, 1);
  assert.equal(read().weighted, 7550);
  assert.equal(read().covered, 1);
  assert.equal(read().unresolved, 16);
  recordOutcome(w, { ...input, status: "cancelled" });
  assert.equal(read().completed, 0);
  assert.equal(read().pending, 2);
  assert.equal(read().cancelled, 1);
  assert.equal(read().changed, 0);
  undo(w, h.id);
  assert.throws(() => recordOutcome(w, input));
  assert.equal(read().approved, 2);
  assert.equal(periodResults(w, f, date, "month").rows.length, 4);
});

test("impact CSV separates unknown days from zero and exports only aggregates", () => {
  const w = seed();
  const f = example(w.school);
  approveDay(w, f, date, previewDay(w, f, date).choices);
  recordOutcome(w, {
    id: w.history[0].id,
    status: "changed",
    indoorChecked: false,
  });
  const result = periodResults(w, { ...f, hours: [] }, date, "week");
  const [, monday, tuesday] = impactCsv(result).split("\r\n");
  assert.equal(monday, "2026-12-28,4,true,95,0,3,0,1,0,2,,,Approval");
  assert.equal(tuesday, "2026-12-29,4,false,,,0,0,0,0,0,,,Example");
});

test("lesson scores separate fresh questions from original claims", () => {
  for (const role of ["Students", "Families", "Staff"]) {
    const set = lessons.filter((l) => l.role === role);
    assert.equal(set.length, 3);
    assert.equal(
      lessonScore(
        role,
        set.map((l) => !l.answer),
        false,
      ),
      0,
    );
    assert.equal(
      lessonScore(
        role,
        set.map((l) => l.correct),
        true,
      ),
      3,
    );
    assert.ok(set.every((l) => l.url.startsWith("https://")));
  }
});

test("observation rates use only paired days and exclude missing counts and later reports", () => {
  const record = seed("respiratory").prevention![1];
  const rows = [
    { ...record, date, incidents: 5, attendance: 100 },
    { ...record, date: "2026-12-27", incidents: undefined, attendance: 200 },
    {
      ...record,
      date: "2026-12-26",
      observation: "none" as const,
      referred: false,
      incidents: undefined,
      attendance: 100,
    },
    { ...record, date: "2026-12-25", incidents: 2, attendance: undefined },
    { ...record, date: "2026-12-29", incidents: 99 },
  ];
  const [week, prior] = historyWeeks(rows, date);
  assert.deepEqual(
    [week.checked, week.counted, week.paired, week.reports, week.rate],
    [4, 3, 2, 7, 2.5],
  );
  assert.equal(prior.rate, null);
  assert.equal(prior.reports, null);
  assert.equal(
    preventionRecord.safeParse({ ...record, incidents: 0 }).success,
    false,
  );
  assert.equal(
    preventionRecord.safeParse({
      ...record,
      observation: "none",
      referred: false,
    }).success,
    false,
  );
  assert.equal(
    preventionRecord.safeParse({ ...record, referred: false }).success,
    false,
  );
  assert.equal(
    preventionRecord.safeParse({ ...record, action: "Review pending" }).success,
    false,
  );
  assert.equal("peak" in preventionRecord.parse(record), false);
});
