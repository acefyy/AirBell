import {
  lessonScore,
  lessons,
  learningCards,
  classScores,
  courseItems,
} from "../lib/lessons";
import { followUps, historyWeeks } from "../lib/prevention";
import { seed } from "../lib/model";
import test from "node:test";
import assert from "node:assert/strict";

test("English and Urdu links share an ID and source for each claim", () => {
  const english = learningCards(false);
  const urdu = learningCards(true);
  assert.equal(new Set(english.map((c) => c.id)).size, 15);
  english.forEach((card, i) => {
    assert.equal(urdu[i].id, card.id);
    assert.equal(urdu[i].url, card.url);
    assert.equal(urdu[i].answer, card.answer);
    assert.match(urdu[i].claim, /\p{Script=Arabic}/u);
    assert.match(urdu[i].reason, /\p{Script=Arabic}/u);
  });
  for (const role of new Set(lessons.map((item) => item.role))) {
    const course = courseItems(role, true);
    assert.equal(course.length, 3);
    for (const item of course)
      assert.match(item.check ?? "", /\p{Script=Arabic}/u);
    assert.equal(
      lessonScore(
        role,
        course.map((item) => item.correct),
        true,
      ),
      3,
    );
  }
});

test("class totals use the answer key and reject impossible votes", () => {
  const votes = [4, 6, 4, 10, 0, 10];
  assert.deepEqual(classScores("Students", 10, votes), {
    before: 18,
    after: 30,
    total: 30,
    change: 40,
  });
  for (const bad of [-1, 11, 1.2])
    assert.throws(() => classScores("Students", 10, [bad, ...votes.slice(1)]));
  assert.throws(() => classScores("Students", 0, votes));
});

test("reminders outlast the chart, respect review status and exclude future dates", () => {
  const row = {
    ...seed("respiratory").prevention![1],
    review: "Awaiting review" as const,
    referred: false,
  };
  const rows = [
    { ...row, date: "2026-12-30" },
    {
      ...row,
      date: "2026-12-27",
      referred: true,
      review: "Further action needed" as const,
    },
    {
      ...row,
      date: "2026-12-28",
      referred: true,
      review: "Review complete" as const,
    },
    { ...row, date: "2026-10-01" },
  ];
  assert.deepEqual(
    followUps(rows, "2026-12-28").map((r) => [r.date, r.task]),
    [
      ["2026-10-01", "Response pending"],
      ["2026-12-27", "Further action needed"],
    ],
  );
  const [week] = historyWeeks(rows, "2026-12-28");
  assert.equal(week.checked, 2);
  assert.equal(week.reportedDays, 2);
});
