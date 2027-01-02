import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
});
const p = await browser.newPage();
const url = process.env.TEST_URL || "http://localhost:3000";
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const see = (text) => p.getByText(text).first().waitFor();
const snap = (name) =>
  p.screenshot({ path: "screens/copilot-" + name + ".png" });
mkdirSync("screens", { recursive: true });
p.on("pageerror", (e) => console.error(e.message));
p.setDefaultTimeout(25000);
try {
  await p.setContent(
    '<div style="font:42px Arial;padding:40px">12:00 - 12:30 Garden club</div>',
  );
  const image = await p.locator("div").screenshot();
  const pdf = await p.pdf({ width: "1000px", height: "240px" });
  await p.goto(url + "/planner?demo", { timeout: 90000 });
  const sidebar = p.locator("aside").first();
  const footer = sidebar.getByRole("navigation", { name: "Workspace" });
  await footer.waitFor();
  assert.deepEqual(await footer.locator("button").allTextContents(), [
    "Ask AirBell",
    "Settings",
  ]);
  assert.doesNotMatch(
    await sidebar.innerText(),
    /Install AirBell|Willow Grove School/,
  );
  await p.evaluate(() => {
    const event = new Event("beforeinstallprompt", { cancelable: true });
    Object.assign(event, {
      prompt: async () => {
        window.didInstall = true;
      },
      userChoice: Promise.resolve({ outcome: "accepted" }),
    });
    window.dispatchEvent(event);
  });
  await click("Settings");
  await click("App installation");
  await click("Install AirBell");
  assert.ok(await p.evaluate(() => window.didInstall));
  await click("Close settings");
  await click("Ask AirBell");
  await p.route("**/api/workspace", async (route) => {
    const { op, input } = route.request().postDataJSON();
    if (op !== "copilot") return route.continue();
    if (input.image || input.timetable)
      return route.fulfill({
        json: {
          rows: [
            {
              date: input.date,
              name: "Garden club",
              start: "12:00",
              end: "12:30",
              type: "Event",
              outdoor: true,
              room: "",
              cohort: "",
              staff: "",
              uncertainty: "",
            },
          ],
        },
      });
    return route.fulfill({
      json: {
        intent: {
          kind: "plan",
          date: input.question.includes("tomorrow") ? "2026-12-29" : input.date,
          hold: "",
          focus: "",
          unavailable: input.question.includes("Main hall")
            ? ["Main hall"]
            : [],
        },
        reply: "Here is your plan.",
      },
    });
  });
  assert.doesNotMatch(
    await p.getByRole("dialog").innerText(),
    /groq|on device/i,
  );
  await p.waitForTimeout(350);
  await snap("chat");
  const message = p.getByRole("textbox", { name: "Message AirBell" });
  const history = [];
  const weekend = async (route) => {
    const { input } = route.request().postDataJSON();
    history.push(input);
    return route.fulfill({
      json: {
        intent: {
          kind: "schedule",
          date: input.question === "scheduie" ? "2027-01-02" : "2027-01-03",
          hold: "",
          focus: "",
          unavailable: [],
        },
        reply:
          input.question === "scheduie"
            ? "Would you like Saturday?"
            : "Here’s Sunday’s timetable.",
      },
    });
  };
  await p.route("**/api/workspace", weekend);
  for (const [prompt, response] of [
    ["Show tomorrow’s timetable", "Sunday, 3 Jan 2027"],
    ["scheduie", "Show it?"],
    ["yes", "Monday, 4 Jan 2027"],
    ["where", "Science lab and Art workshop"],
  ]) {
    await message.fill(prompt);
    await message.press("Enter");
    await see(response);
    if (prompt === "yes") {
      await p
        .getByRole("log")
        .getByText("07:30–08:00", { exact: true })
        .waitFor();
      await snap("schedule");
    }
  }
  assert.equal(history[2].previous.at(-1).offeredDate, "2027-01-04");
  assert.doesNotMatch(
    await p.getByRole("log").innerText(),
    /Nothing scheduled|Here’s Sunday/,
  );
  await snap("followup");
  await click("New chat");
  await p.unroute("**/api/workspace", weekend);
  const formatted = async (route) =>
    route.fulfill({
      json: {
        intent: {
          kind: "help",
          date: "",
          focus: "",
          hold: "",
          unavailable: [],
        },
        reply:
          "### Review your plan\n\n1. Open **Timetable**.\n2. Select a day.\n\n![external](https://example.org/pixel) <img src='/pixel'>",
      },
    });
  await p.route("**/api/workspace", formatted);
  await message.fill("How do I find my plan?");
  await message.press("Enter");
  const log = p.getByRole("log");
  await log.getByRole("heading", { name: "Review your plan" }).waitFor();
  assert.equal(await log.getByRole("listitem").count(), 2);
  assert.equal(await log.locator("strong").innerText(), "Timetable");
  assert.equal(await log.locator("img").count(), 0);
  assert.doesNotMatch(await log.innerText(), /###|\*\*|pixel/);
  await snap("formatted");
  await click("New chat");
  await p.unroute("**/api/workspace", formatted);
  await message.fill("Keep this draft");
  await click("Scan my timetable");
  const invalid = p.waitForEvent("filechooser");
  await click("Photo or image");
  await (
    await invalid
  ).setFiles({
    name: "broken.png",
    mimeType: "image/png",
    buffer: Buffer.from("invalid image"),
  });
  await see("Couldn’t read this file");
  assert.equal(
    await p.getByRole("button", { name: "Scan timetable" }).isDisabled(),
    true,
  );
  await click("Remove attachment");
  assert.equal(await message.inputValue(), "Keep this draft");
  await message.fill("What needs review?");
  await message.press("Enter");
  await click("Adjust rooms");
  await snap("rooms");
  await click("Cancel");
  await click("Adjust rooms");
  await p.getByText("Main hall", { exact: true }).last().click();
  await click("Recalculate");
  await see("Excluded rooms · Main hall");
  await message.fill("What about tomorrow?");
  await click("Send message");
  await see("Tuesday, 29 Dec 2026");
  await click("Review day plan");
  await see("Day plan · Tuesday");
  await click("Back to chat");
  await see("Tuesday, 29 Dec 2026");
  await click("New chat");
  await click("What if Main hall is closed?");
  await see("Excluded rooms · Main hall");
  await snap("answer");
  await click("Review day plan");
  assert.equal(
    await p.getByRole("checkbox", { name: "Main hall" }).isChecked(),
    true,
  );
  await click("Back to chat");
  await click("Close");
  await p.setViewportSize({ width: 375, height: 812 });
  await click("Menu");
  await click("Ask AirBell");
  await click("Attach timetable");
  await p.waitForTimeout(300);
  await snap("mobile");
  for (const [name, mimeType, buffer] of [
    ["page.pdf", "application/pdf", pdf],
    ["page.png", "image/png", image],
  ]) {
    if (name.endsWith("png")) await click("Attach timetable");
    const picker = p.waitForEvent("filechooser");
    await click(name.endsWith("pdf") ? "PDF document" : "Photo or image");
    await (await picker).setFiles({ name, mimeType, buffer });
    await p.getByText(name, { exact: true }).waitFor();
    await snap("preview");
    await click("Scan timetable");
    await see("Review 1 activity");
    await snap(name);
    assert.equal(
      await p.getByRole("button", { name: "Import activities" }).isDisabled(),
      true,
    );
    if (name.endsWith(".pdf")) {
      await click("Remove attachment");
    }
  }
  await p.getByText("Edit activity", { exact: true }).first().click();
  await p
    .getByLabel("Activity name", { exact: true })
    .first()
    .fill("Garden club");
  await p.getByText("I checked these activities", { exact: false }).click();
  await click("Import activities");
  await see("Garden club");
  await click("Menu");
  await click("Ask AirBell");
  await click("Attach timetable");
  await click("Paste timetable");
  await p.getByLabel("Timetable text").fill("12:00-12:30 Garden club");
  await click("Scan timetable");
  await see("Conflicts with Garden club");
  assert.equal(
    await p.getByRole("button", { name: "Import activities" }).isDisabled(),
    true,
  );
  // Exercise the signed-in chat UI without sending a live provider request.
  const questions = [];
  await p.route("**/api/workspace", async (route) => {
    const { op, input } = route.request().postDataJSON();
    if (op !== "copilot") return route.continue();
    questions.push(input);
    if (questions.length === 2)
      return route.fulfill({
        status: 502,
        json: { error: "Mock provider error" },
      });
    await new Promise((resolve) => setTimeout(resolve, 700));
    return route.fulfill({
      json: {
        intent: {
          date: input.date,
          kind: "plan",
          focus: "",
          hold: "",
          unavailable: [],
        },
        reply: "Here are the proposed changes.",
      },
    });
  });
  await p.goto(url + "/planner?demo");
  await click("Menu");
  await click("Ask AirBell");
  await message.fill("Show proposed changes");
  await message.press("Enter");
  await see("Checking your plan");
  await see("3 proposed changes");
  await snap("phone-plan");
  await message.fill("Why?");
  await click("Send message");
  await see("Mock provider error");
  await click("Retry");
  await click("Review day plan");
  assert.deepEqual(questions[2].previous, [
    {
      question: "Show proposed changes",
      reply: "",
      date: "2026-12-28",
      result: "plan",
    },
  ]);
  await snap("approval");
  await click("Approve 3 changes");
  await see("3 changes approved for this day");
  console.log("Copilot browser checks passed");
} catch (e) {
  await snap("failure");
  console.log((await p.locator("body").innerText()).slice(-900));
  throw e;
} finally {
  await browser.close();
}
