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
  await click("Ask AirBell");
  const blocked = await p.request.post(url + "/api/workspace", {
    headers: { Origin: new URL(url).origin },
    data: {
      op: "copilot",
      input: { date: "2026-12-28", question: "What needs review?" },
    },
  });
  assert.equal(blocked.status(), 403);
  await p.waitForTimeout(350);
  await snap("chat");
  const message = p.getByRole("textbox", { name: "Message AirBell" });
  await message.fill("What needs review?");
  await message.press("Enter");
  await click("Adjust rooms");
  await p.getByText("Main hall", { exact: true }).last().click();
  await click("Recalculate");
  await see("Excluded rooms · Main hall");
  await message.fill("What about tomorrow?");
  await click("Send message");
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
  await click("Cancel");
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
    await p
      .locator("input[type=file]")
      .last()
      .setInputFiles({ name, mimeType, buffer });
    await click("Scan on device");
    await see("Review 1 activity");
    await snap(name);
    assert.equal(
      await p.getByRole("button", { name: "Import activities" }).isDisabled(),
      true,
    );
    if (name.endsWith(".pdf")) {
      await click("Back to scan");
      await click("Change file");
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
  await p
    .getByLabel("Paste or correct timetable text")
    .fill("12:00-12:30 Garden club");
  await click("Preview text");
  await see("Conflicts with Garden club");
  assert.equal(
    await p.getByRole("button", { name: "Import activities" }).isDisabled(),
    true,
  );
  // Exercise the signed-in chat UI without sending a live provider request.
  const questions = [];
  await p.route("**/api/workspace", async (route) => {
    const { op, input } = route.request().postDataJSON();
    if (op !== "copilot") {
      const response = await route.fetch();
      return route.fulfill({
        response,
        json: { ...(await response.json()), cloudCopilot: true },
      });
    }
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
  await see("Here are the proposed changes.");
  await message.fill("Why?");
  await click("Send message");
  await see("Mock provider error");
  await click("Retry");
  await click("Review day plan");
  assert.deepEqual(questions[2].previous, ["Show proposed changes"]);
  console.log("Copilot browser checks passed");
} catch (e) {
  await snap("failure");
  console.log((await p.locator("body").innerText()).slice(-900));
  throw e;
} finally {
  await browser.close();
}
