import test from "node:test";
import assert from "node:assert/strict";
import { seed, today } from "../lib/model";
import { example } from "../lib/forecast";
import {
  answerPlan,
  respond,
  conversationHistory,
  type Intent,
  draftRow,
  type ScanRow,
  validateDraft,
} from "../lib/copilot";
import { allowCopilot, interpret } from "../lib/copilot-server";

const w = seed(),
  f = example(w.school),
  date = today(w.school, true);
const intent: Intent = {
  kind: "plan",
  date,
  hold: "",
  focus: "",
  unavailable: [],
};
const ask = (change: Partial<Intent>) =>
  answerPlan({ ...intent, ...change }, w, f);
const garden: ScanRow = {
  date,
  name: "Garden club",
  start: "12:00",
  end: "12:30",
  cohort: "Grade 5",
  room: "Garden",
  staff: "Team A",
  outdoor: null,
  type: "Event",
  uncertainty: "",
};
test("Copilot proposals use school rules without mutating the workspace", () => {
  const original = structuredClone(w);
  const closed = ask({ unavailable: ["Main hall"] });
  assert.deepEqual(closed.proposal?.rooms, ["Main hall"]);
  assert.match(closed.impact, /95 → 30/);
  assert.match(closed.impact, /65 outdoor minutes/);
  assert.match(
    ask({ hold: "Grade 6 PE" }).lines.find((a) => a.name === "Morning recess")!
      .detail,
    /12:00/,
  );
  const next = ask({
    date: "2026-12-29",
    unavailable: ["Main hall"],
    focus: "recess",
  });
  assert.equal(next.date, "2026-12-29");
  assert.deepEqual(next.rooms, ["Main hall"]);
  assert.deepEqual(w, original);
});
test("Unknown forecasts and unsupported requests stay explicit", () => {
  assert.match(answerPlan(intent, w, { ...f, hours: [] }).impact, /incomplete/);
  assert.throws(() => ask({ kind: "unsupported" }));
  assert.throws(() =>
    answerPlan({ ...intent, unavailable: ["Invented room"] }, w, f),
  );
  assert.equal(ask({ kind: "schedule" }).lines.length, 6);
  assert.equal(ask({ kind: "schedule" }).proposal, undefined);
});
test("Scan handles times, structured columns, conflicts and missing information", () => {
  const rows = [
    garden,
    {
      ...garden,
      date: "2026-12-29",
      start: "13:00",
      end: "13:30",
      outdoor: false,
    },
    { ...garden, name: "Grade 6 PE", start: "08:15", end: "09:00" },
    { ...garden, start: "12:50", end: "11:00" },
  ].map(draftRow);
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
test("Planner commands recover from the clarification replies seen in the live demo", async () => {
  const clarification = {
    intent: { ...intent, kind: "clarify", date: "" },
    reply: "Which activity would you like to reschedule?",
  };
  const send: typeof fetch = async () =>
    Response.json({
      choices: [{ message: { content: JSON.stringify(clarification) } }],
    });
  const run = async (question: string, selected = date, school = w) => {
    const result = await interpret({ question, date: selected }, school, send);
    assert.ok("intent" in result);
    return respond(question, result.intent, result.reply, undefined, school, f);
  };
  const review = await run("What needs review?");
  assert.equal(review.answer?.title, "3 proposed changes");
  assert.equal(review.reply, "");
  const closed = await run("What if Main hall is closed?");
  assert.deepEqual(closed.answer?.proposal?.rooms, ["Main hall"]);
  assert.match(closed.answer!.impact, /95 → 30/);
  assert.equal(closed.answer?.title, "2 proposed changes · 1 still to review");
  const skip = await run("Skip Grade 6 PE");
  assert.equal(skip.answer?.hold, "Grade 6 PE");
  assert.equal(
    skip.answer?.lines.find((line) => line.name === "Morning recess")?.detail,
    "Move to 12:00–12:20",
  );
  const selected = "2026-12-30";
  assert.equal(
    (await run("Show my day plan", selected)).answer?.date,
    selected,
  );
  assert.equal(
    (await run("What needs review today?", selected)).answer?.date,
    date,
  );
  const tomorrow = await run(
    "What if the GYM is unavailable tomorrow?",
    selected,
  );
  assert.equal(tomorrow.answer?.date, "2026-12-29");
  assert.deepEqual(tomorrow.answer?.rooms, ["Gym"]);
  const schedule = await run("Show tomorrow’s timetable", selected);
  assert.equal(schedule.answer?.date, "2026-12-29");
  assert.equal(schedule.answer?.proposal, undefined);
  const followUp = await interpret(
    {
      question: "What if Main hall is closed?",
      date: selected,
      previous: conversationHistory([schedule]),
    },
    w,
    send,
  );
  assert.ok("intent" in followUp);
  assert.equal(followUp.intent.date, "2026-12-29");
  assert.deepEqual(followUp.intent.unavailable, ["Main hall"]);
  const other = await run(
    "What if Activity room is closed?",
    date,
    seed("respiratory"),
  );
  assert.deepEqual(other.answer?.rooms, ["Activity room"]);
  for (const q of [
    "How do I review?",
    "What if Gym is closed and I skip PE?",
    "What if Library is closed?",
    "Is PE safe?",
    "Approve my day plan",
  ]) {
    const result = await run(q);
    assert.equal(result.answer, undefined);
    assert.equal(result.reply, clarification.reply);
  }
});

test("Groq receives only requested content and invalid replies are rejected", async () => {
  const rows = [garden];
  const replies = [
    { intent, reply: "Let’s check." },
    { rows },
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
    previous: [
      {
        question: "Show the timetable",
        reply: "",
        date,
        result: "schedule" as const,
      },
    ],
  };
  assert.deepEqual(await interpret(query, w, send), {
    intent,
    reply: "",
  });
  assert.deepEqual(await interpret({ date, image: "/9j/AAAA" }, w, send), {
    rows,
  });
  assert.deepEqual(
    await interpret({ date, timetable: "Garden club at noon" }, w, send),
    { rows },
  );
  assert.match(calls[2], /Garden club at noon/);
  assert.match(calls[0], /Show the timetable/);
  assert.match(calls[1], /image_url/);
  assert.doesNotMatch(
    calls.join(""),
    /Willow Grove|School team|Morning assembly/,
  );
  await assert.rejects(interpret(query, w, send));
});
test("A weekend request offers the next populated day and follows that offer", () => {
  const sunday: Intent = { ...intent, kind: "schedule", date: "2027-01-03" };
  const start = respond(
    "Show tomorrow’s timetable",
    sunday,
    "Here it is.",
    undefined,
    w,
    f,
  );
  assert.equal(start.answer, undefined);
  assert.equal(start.offer?.date, "2027-01-04");
  assert.match(start.reply, /Sunday/);
  const saturday: Intent = { ...sunday, date: "2027-01-02" };
  const clarification = respond(
    "scheduie",
    saturday,
    "Would you like Saturday?",
    start,
    w,
    f,
  );
  assert.equal(clarification.answer, undefined);
  assert.match(clarification.reply, /Monday/);
  const yes = respond("yes", sunday, "Here’s Sunday.", clarification, w, f);
  assert.equal(yes.answer?.date, "2027-01-04");
  assert.equal(yes.answer?.lines.length, 6);
  assert.equal(yes.reply, "");
  const where = respond("where", sunday, "Which day?", yes, w, f);
  assert.deepEqual(
    where.locations?.find((group) => group.place === "Room 2")?.names,
    ["Science lab", "Art workshop"],
  );
  assert.equal(
    where.locations?.find((group) => group.place === "Outdoors")?.names.length,
    4,
  );
  assert.equal(where.reply, "");
  assert.equal(where.answer, undefined);
  const history = conversationHistory([start, clarification, yes, where]);
  assert.equal(history.length, 3);
  assert.equal(history[0].offeredDate, "2027-01-04");
  assert.doesNotMatch(JSON.stringify(history), /Room 2|Science lab/);
});
test("A clarification never also displays a schedule and confirms the offered day", () => {
  const check = respond(
    "schedule",
    { ...intent, kind: "schedule" },
    "Do you mean Monday?",
    undefined,
    w,
    f,
  );
  assert.equal(check.answer, undefined);
  assert.equal(
    respond("yes", { ...intent, date: "2026-12-29" }, "", check, w, f).answer
      ?.date,
    date,
  );
  assert.equal(respond("no", intent, "", check, w, f).answer, undefined);
  const empty = respond(
    "Show the schedule",
    intent,
    "",
    undefined,
    { ...w, items: [] },
    f,
  );
  assert.equal(empty.answer, undefined);
  assert.equal(empty.offer, undefined);
  assert.match(empty.reply, /attach a timetable/);
});
