import { preventionSummary } from "../lib/prevention";
import test from "node:test";
import assert from "node:assert/strict";
import { morningBrief, morningDate } from "../lib/digest";
import { approveDay, previewDay } from "../lib/day-plan";
import {
  changeOccurrence,
  applied,
  impact,
  measure,
  needsReview,
  plan,
} from "../lib/engine";
import { familyDraft, noticeForecast } from "../lib/family-notice";
import { noticeTranslations, translationsSchema } from "../lib/notice-language";
import { example } from "../lib/forecast";
import { on, profile, seed } from "../lib/model";

const date = "2026-12-28";

test("the same forecast crosses the respiratory policy but stays below the school threshold", () => {
  const w = seed("respiratory");
  const f = example(w.school);
  const rows = on(w.items, date);
  const skillsClub = rows.find((a) => a.extraPrecautions)!;
  const gamesClub = rows.find((a) => a.name === "Outdoor games club")!;
  assert.deepEqual(measure(skillsClub, w.school, f), {
    peak: 88,
    risk: 20,
    missing: 0,
  });
  assert.deepEqual(measure(gamesClub, w.school, f), {
    peak: 88,
    risk: 0,
    missing: 0,
  });
  assert.equal(needsReview(skillsClub, w, f), true);
  assert.equal(needsReview(gamesClub, w, f), false);
  assert.equal(plan(skillsClub, w, f).after?.room, "Activity room");
  assert.equal(
    profile.safeParse({ ...w.school, precautionLimit: 101 }).success,
    false,
  );

  const selected = previewDay(w, f, date);
  assert.deepEqual([selected.before, selected.after], [115, 0]);
  assert.equal(selected.preserved, 115);
  assert.equal(selected.missingMinutes, 0);
  assert.equal(previewDay(w, f, date, new Set([skillsClub.id])).preserved, 95);
  const uncovered = previewDay(w, { ...f, hours: [] }, date);
  assert.equal(uncovered.preserved, 0);
  assert.ok(uncovered.missingMinutes > 0);
  approveDay(w, f, date, selected.choices);
  assert.deepEqual(impact(w, f, date).totals, [115, 0]);
  assert.equal(
    on(w.items, date).find((a) => a.name === gamesClub.name)?.outdoor,
    true,
  );
  const changes = applied(w);
  const draft = familyDraft(changes, date, true);
  const evidence = noticeForecast(changes);
  const urdu = familyDraft(changes, date, true, "ur");
  assert.match(urdu.body, /باہر کھیل کی مشق/u);
  assert.match(urdu.body, /سرگرمی کا کمرہ/u);
  const spanish = familyDraft(changes, date, true, "es");
  assert.match(spanish.body, /pronóstico de calidad del aire/);
  assert.deepEqual(noticeTranslations({}), {});
  assert.deepEqual(noticeTranslations({ urdu }), { ur: urdu });
  assert.deepEqual(
    noticeTranslations({ urdu, translations: { es: spanish } }),
    { es: spanish },
  );
  assert.equal(
    translationsSchema.safeParse({ es: spanish, ur: urdu }).success,
    true,
  );
  assert.equal(
    translationsSchema.safeParse({ unsupported: spanish }).success,
    false,
  );
  assert.ok(!draft.body.includes("Skills club staff"));
  assert.equal(evidence.find((e) => e.name === skillsClub.name)?.threshold, 75);
  assert.equal(evidence.find((e) => e.name === skillsClub.name)?.peak, 88);
});

test("rescheduling keeps the respiratory threshold and the room-free demo keeps unresolved minutes", () => {
  const w = seed("respiratory");
  const a = on(w.items, date).find((a) => a.extraPrecautions)!;
  const f = example(w.school);
  const fallback = plan({ ...a, alternative: "" }, w, f);
  assert.equal(fallback.after?.extraPrecautions, true);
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

test("single changes preserve weekly dates and reject conflicts atomically", () => {
  const w = seed("standard");
  const next = "2027-01-04";
  const event = on(w.items, next)[0];
  const original = structuredClone(w);
  assert.throws(
    () =>
      changeOccurrence(w, event.id, next, {
        ...event,
        weekly: false,
        start: "08:20",
        end: "08:50",
      }),
    /Conflicts/,
  );
  assert.deepEqual(w, original);
  changeOccurrence(w, event.id, next, {
    ...event,
    weekly: false,
    name: "Welcome",
  });
  assert.equal(on(w.items, next)[0].name, "Welcome");
  assert.equal(on(w.items, date)[0].name, event.name);
  assert.throws(() => changeOccurrence(w, event.id, next));
  changeOccurrence(w, event.id, date);
  assert.equal(on(w.items, date).length, 5);
  assert.equal(on(w.items, "2027-01-11")[0].name, event.name);
});
test("room limits apply before suggesting a move and during approval", () => {
  const w = seed("standard");
  const f = example(w.school);
  const event = on(w.items, date)[0];
  const proposed = previewDay(w, f, date);
  w.school.roomLimits = [{ room: "Main hall", capacity: 25 }];
  assert.match(
    plan({ ...event, groupSize: undefined }, w, f).reason,
    /Enter group size/,
  );
  assert.throws(() => approveDay(w, f, date, proposed.choices));
  assert.equal(plan({ ...event, groupSize: 26 }, w, f).after, undefined);
  assert.equal(
    plan({ ...event, groupSize: 25 }, w, f).after?.room,
    "Main hall",
  );
  const rule = w.school.roomLimits[0];
  rule.extraDates = ["2026-12-30", date];
  assert.match(plan({ ...event, groupSize: 25 }, w, f).reason, /unavailable/);
  rule.extraDates = [];
  rule.blockedWeekdays = [2];
  assert.equal(
    plan({ ...event, groupSize: 25 }, w, f).after?.room,
    "Main hall",
  );
  rule.blockedWeekdays = [1, 2];
  assert.match(plan({ ...event, groupSize: 25 }, w, f).reason, /unavailable/);
  rule.blockedWeekdays = [];
  w.school.roomLimits[0].unavailable = date;
  assert.match(plan({ ...event, groupSize: 25 }, w, f).reason, /unavailable/);
});

test("morning brief follows local teaching hours and excludes private details", () => {
  const w = seed("standard");
  const f = example(w.school);
  assert.equal(morningDate(w.school, Date.parse("2026-12-28T01:30Z")), date);
  assert.equal(morningDate(w.school, Date.parse("2026-12-28T02:00Z")), null);
  assert.equal(
    morningDate(
      { ...w.school, open: "00:30" },
      Date.parse("2026-12-27T18:40Z"),
    ),
    date,
  );
  w.items[0].notes = "Private details";
  const text = morningBrief(w, f, date, false);
  assert.match(text, /3 to review/);
  assert.doesNotMatch(text, /Private details|School team/);
  assert.match(
    morningBrief(w, { ...f, hours: [] }, date, false),
    /4 with incomplete forecast/,
  );
});

test("flagged minutes reconcile across preview, approval and partial coverage", () => {
  const w = seed(),
    f = example(w.school);
  const preview = previewDay(w, f, date);
  assert.deepEqual(preview.breakdown, {
    indoors: 30,
    shifted: 65,
    remaining: 0,
    participantMinutes: 7550,
    withoutSize: 0,
  });
  const pe = w.items.find((a) => a.name === "Grade 6 PE" && a.date === date)!;
  const partial = previewDay(w, f, date, new Set([pe.id]));
  assert.equal(partial.breakdown?.remaining, 45);
  assert.equal(partial.breakdown?.participantMinutes, 6200);
  approveDay(w, f, date, preview.choices);
  assert.deepEqual(impact(w, f, date).breakdown, preview.breakdown);
  assert.equal(impact(w, { ...f, hours: [] }, date).breakdown, null);
});

test("missing sizes suppress weighted totals and unavailable rooms leave time flagged", () => {
  const w = seed("no-indoor"),
    f = example(w.school);
  w.items.forEach((a) => {
    a.groupSize = undefined;
  });
  const preview = previewDay(w, f, date);
  assert.deepEqual(preview.breakdown, {
    indoors: 0,
    shifted: 65,
    remaining: 30,
    participantMinutes: null,
    withoutSize: 2,
  });
  assert.equal(previewDay(w, { ...f, hours: [] }, date).breakdown, null);
});

test("reducing intensity alone earns no reduction in outdoor minutes", () => {
  const w = seed("no-indoor");
  w.items = [on(w.items, date)[0]];
  const f = example(w.school);
  const preview = previewDay(
    w,
    {
      ...f,
      hours: f.hours.map((hour) => ({ ...hour, aqi: 125 })),
    },
    date,
  );
  assert.equal(preview.rows[0].p.action, "Reduce intensity");
  assert.equal(preview.breakdown?.participantMinutes, 0);
  assert.equal(preview.breakdown?.remaining, 30);
  assert.equal(preview.preserved, 0);
});

test("only paired observations count and older unresolved reports remain visible", () => {
  const records = seed("respiratory").prevention!;
  const summary = preventionSummary(records, date);
  assert.deepEqual(
    [
      summary.checked,
      summary.reported,
      summary.matched,
      summary.previous,
      summary.current,
    ],
    [4, 2, 4, 1, 2],
  );
  const historical = { ...records[1], referred: false };
  const future = { ...historical, date: "2026-12-29" };
  const filtered = preventionSummary(
    [historical, future, { ...records[6], observation: "unknown" }],
    date,
  );
  assert.deepEqual(filtered.open, [historical.date]);
  assert.equal(filtered.matched, 0);
  assert.equal(filtered.checked, 0);
});
