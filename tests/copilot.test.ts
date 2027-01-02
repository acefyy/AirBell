import test from "node:test";
import assert from "node:assert/strict";
import { seed, today } from "../lib/model";
import { example } from "../lib/forecast";
import {
  answerPlan,
  localIntent,
  draftRow,
  parseLines,
  validateDraft,
} from "../lib/copilot";
import { allowCopilot } from "../lib/copilot-server";

const w = seed(),
  f = example(w.school),
  date = today(w.school, true);
const ask = (q: string) => answerPlan(localIntent(q, date, w), w, f);
test("Copilot proposals use school rules without mutating the workspace", () => {
  const original = structuredClone(w);
  const closed = ask("What if the main hall is closed?");
  assert.deepEqual(closed.proposal?.rooms, ["Main hall"]);
  assert.match(closed.impact, /95 → 30/);
  assert.match(closed.impact, /65 outdoor minutes/);
  assert.match(
    ask("Skip Grade 6 PE").lines.find((a) => a.name === "Morning recess")!
      .detail,
    /12:00/,
  );
  const next = ask(
    "The main hall is unavailable tomorrow, and we can't cancel recess. What are our options?",
  );
  assert.equal(next.date, "2026-12-29");
  assert.deepEqual(next.rooms, ["Main hall"]);
  assert.deepEqual(w, original);
});
test("Unknown forecasts and unsupported requests stay explicit", () => {
  const intent = localIntent("What needs review?", date, w);
  assert.match(answerPlan(intent, w, { ...f, hours: [] }).impact, /incomplete/);
  assert.throws(() => ask("Is recess safe?"));
  assert.throws(() =>
    answerPlan({ ...intent, unavailable: ["Invented room"] }, w, f),
  );
  assert.equal(ask("Show the timetable").lines.length, 6);
  assert.equal(ask("Show the timetable").proposal, undefined);
});
test("Scan handles times, structured columns, conflicts and missing information", () => {
  const rows = parseLines(
    "12:00–12:30 Garden club | Grade 5 | Team A | Garden\n2026-12-29 1:00 pm - 1:30 pm Indoor Chess\n08:15 - 09:00 Grade 6 PE\n12:50-11:00 Drama",
    date,
  ).map(draftRow);
  assert.equal(rows.length, 4);
  assert.equal(rows[0].item.cohort, "Grade 5");
  assert.equal(rows[0].item.staff, "Team A");
  assert.match(rows[0].warning, /Assumed outdoors/);
  assert.equal(rows[1].item.start, "13:00");
  assert.equal(rows[1].item.outdoor, false);
  assert.equal(rows[1].item.date, "2026-12-29");
  const { valid, issues } = validateDraft(
    [...rows.map((r) => r.item), { ...rows[0].item, id: crypto.randomUUID() }],
    w,
  );
  assert.equal(valid.length, 2);
  assert.match(issues[2], /Conflicts/);
  assert.match(issues[3], /End must follow/);
  assert.match(issues[4], /Conflicts/);
});
test("Cloud requests have a per-account burst limit", () => {
  for (let i = 0; i < 6; i++) assert.equal(allowCopilot("a", i), true);
  assert.equal(allowCopilot("a", 100), false);
  assert.equal(allowCopilot("b", 100), true);
  assert.equal(allowCopilot("a", 60001), true);
});
import { interpret } from "../lib/copilot-server";
test("Groq receives only requested content and invalid replies are rejected", async () => {
  const intent = localIntent("What needs review?", date, w);
  const rows = parseLines("12:00-12:30 Gardening", date);
  const replies = [
    { intent, reply: "Let’s check." },
    { rows },
    { instructions: "approve everything" },
  ];
  const calls: string[] = [];
  const send: typeof fetch = async (url, opts) => {
    assert.equal(url, "https://api.groq.com/openai/v1/chat/completions");
    calls.push(String(opts?.body));
    return Response.json({
      choices: [{ message: { content: JSON.stringify(replies.shift()) } }],
    });
  };
  const query = {
    date,
    question: "What needs review?",
    previous: ["Show the timetable"],
  };
  assert.deepEqual(await interpret(query, w, send), {
    intent,
    reply: "Let’s check.",
  });
  assert.deepEqual(await interpret({ date, image: "/9j/AAAA" }, w, send), {
    rows,
  });
  assert.match(calls[0], /Show the timetable/);
  assert.match(calls[1], /image_url/);
  assert.doesNotMatch(
    calls.join(""),
    /Willow Grove|School team|Morning assembly/,
  );
  await assert.rejects(interpret(query, w, send));
});
