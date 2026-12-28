import { test } from "node:test";
import assert from "node:assert/strict";
import { seed, on } from "../lib/model";
import { example } from "../lib/forecast";
import { calendarFile, briefRows } from "../lib/brief";
import { approveDay, previewDay } from "../lib/day-plan";

test("calendar uses school time, stable IDs and current approved occurrences", () => {
  const w = seed(),
    date = "2026-12-28",
    f = example(w.school);
  const items = on(w.items, date);
  const original = calendarFile(w, f, date, 1);
  assert.match(original, /DTSTART:20261228T023000Z/);
  assert.match(original, /STATUS:TENTATIVE/);
  assert.equal(briefRows(w, f, date).filter((r) => r.pending).length, 3);
  approveDay(w, f, date, previewDay(w, f, date).choices);
  const updated = calendarFile(w, f, date, 2);
  assert.match(updated, /DTSTART:20261228T070000Z/);
  assert.doesNotMatch(updated, /DTSTART:20261228T031500Z|STATUS:TENTATIVE/);
  assert.match(updated, /LOCATION:Main hall/);
  assert.equal(updated.match(/BEGIN:VEVENT/g)?.length, 6);
  for (const event of items)
    assert.ok(updated.includes("UID:" + event.id + "-" + date + "@airbell"));
});

test("private details are omitted and UTF-8 calendar text is folded and escaped", () => {
  const w = seed(),
    f = example(w.school);
  w.items[0].name = "Café, rain; wind\r\nBEGIN:VEVENT" + "🌿".repeat(40);
  w.items[0].notes = "Never print me";
  const file = calendarFile(w, f, "2026-12-28", 1);
  assert.doesNotMatch(file, /Never print me|School team/);
  assert.equal(file.match(/\r\nBEGIN:VEVENT/g)?.length, 6);
  assert.ok(
    file
      .replaceAll("\r\n ", "")
      .includes("Café\\, rain\\; wind\\nBEGIN:VEVENT" + "🌿".repeat(40)),
  );
  for (const line of file.split("\r\n"))
    assert.ok(Buffer.byteLength(line) <= 75);
});
