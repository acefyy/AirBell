import test from "node:test";
import assert from "node:assert/strict";
import { dates } from "../lib/replay";
import {
  scenarioSchema,
  standardScenario as school,
  simulateDay,
  summarize,
  simulationCsv,
} from "../lib/simulation";

test("custom replay reproduces the published season and reconciles all changes", () => {
  const rows = dates.map((d) => simulateDay(d, school, true));
  const s = summarize(rows);
  assert.equal(s.covered, 65);
  assert.equal(s.before, 9845);
  assert.equal(s.after, 4095);
  assert.equal(s.indoors + s.shifted, 5750);
  assert.equal(s.reduction?.toFixed(1), "58.4");
  assert.ok(
    rows
      .filter((r) => r.paused)
      .every((r) => r.before === r.after && r.weighted === 0),
  );
  const csv = simulationCsv(rows, school).split("\r\n");
  assert.equal(csv.length, 66);
  assert.equal(
    csv.slice(1).reduce((sum, line) => sum + Number(line.split(",")[6]), 0),
    s.weighted,
  );
  assert.equal(csv[0].split(",").length, csv[1].split(",").length);
});
test("room capacity and group size affect indoor placement and weighted results", () => {
  const date = "2024-11-15";
  const base = simulateDay(date, school, false);
  assert.equal(base.after, 20);
  assert.equal(base.weighted, 30 * 180 + 45 * 30 + 60 * 30);
  assert.equal(
    simulateDay(date, { ...school, hallCapacity: 179 }, false).after,
    50,
  );
  assert.equal(
    simulateDay(date, { ...school, gymCapacity: 29 }, false).after,
    80,
  );
  const smaller = structuredClone(school);
  smaller.sessions[0].people = 90;
  smaller.sessions[2].duration = 35;
  const row = simulateDay(date, smaller, false);
  assert.equal(row.before, 170);
  assert.equal(row.after, 35);
  assert.equal(row.weighted, base.weighted - 30 * 90);
});
test("school constraints, review levels and missing days remain independent", () => {
  const fixed = { ...school, hall: false, gym: false, flexible: false };
  const row = simulateDay("2024-11-15", fixed, false);
  assert.equal(row.after, row.before);
  assert.equal(simulateDay("2024-09-20", school, false).before, 0);
  assert.ok(
    (simulateDay("2024-09-20", { ...school, limit: 51 }, false).before ?? 0) >
      0,
  );
  const missing = {
    ...row,
    before: null,
    after: null,
    shifted: null,
    indoors: null,
    weighted: null,
  };
  assert.equal(summarize([missing]).covered, 0);
  assert.equal(summarize([missing]).reduction, null);
  assert.match(simulationCsv([missing], fixed), /false,,,,,,07:00/);
  assert.equal(scenarioSchema.safeParse(school).success, true);
  for (const change of [
    { open: "08:00" },
    { close: "13:00" },
    { limit: 102 },
    { gymCapacity: 0 },
    { hallCapacity: 2.5 },
  ])
    assert.equal(
      scenarioSchema.safeParse({ ...school, ...change }).success,
      false,
    );
  const long = structuredClone(school);
  long.sessions[3].duration = 90;
  long.close = "14:00";
  assert.equal(scenarioSchema.safeParse(long).success, false);
});
