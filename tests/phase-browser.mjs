import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
});
const p = await browser.newPage({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});
p.setDefaultTimeout(18000);
const base = process.env.TEST_URL || "http://localhost:3000";
const button = (name) => p.getByRole("button", { name, exact: true }).first();
const click = (name) => button(name).click();
const see = (text) => p.getByText(text, { exact: false }).first().waitFor();
const fit = async () =>
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
try {
  await p.goto(base + "/replay");
  await click("Heavy smog");
  await see("155 → 155 flagged outdoor minutes");
  await fit();
  await p.goto(base + "/learn");
  await click("Families");
  for (const answer of [
    "False",
    "True",
    "False",
    "Try three new questions",
    "Yes",
    "No",
    "Yes",
  ])
    await click(answer);
  await see("Before 3 / 3 · After 3 / 3");
  await p.getByLabel("Search topics or claims").fill("particles");
  await see("1 of 9 claims");
  await fit();
  console.log("Learning passed");
  await p.goto(base + "/planner?demo");
  await click("Preview day plan");
  await click("Approve 3 changes");
  await click("View impact");
  await see("Lahore · historical replay");
  await click("Heavy smog");
  await see("155 → 155 flagged outdoor minutes");
  await click("Lower AQI");
  await see("0 → 0 flagged outdoor minutes");
  await click("Monthly");
  await see("4 days");
  await fit();
  const indoor = p.getByText("Staff checked indoor air").first();
  await indoor.click();
  await p
    .locator("button")
    .filter({ hasText: "Ran as planned" })
    .last()
    .click();
  await see("1 / 3 approved");
  await p.reload();
  await see("Outdoor activities");
  await click("View impact");
  await see("1 / 3 approved");
  console.log("Replay, monthly coverage and saved result passed");
  await p.goto(base + "/planner?demo=respiratory");
  await click("Open prevention workflow");
  await p.getByLabel("School attendance (optional)").fill("200");
  const select = async (name, option) => {
    const trigger = p.getByRole("button", { name }).first();
    await trigger.scrollIntoViewIfNeeded();
    await trigger.focus();
    await trigger.press("Enter");
    await p.getByRole("option", { name: option, exact: true }).click();
  };
  await select("Staff observation", "Breathing symptoms reported");
  await p
    .getByLabel("Reports received (leave blank if count unknown)")
    .fill("4");
  await select("Follow-up responsibility", "Health lead");
  await select("Recommended action", "Check rooms");
  await p.getByText("Staff carried out the recommended action").click();
  await click("Save prevention check");
  await see("Saved for this day");
  await see("Health lead · Check rooms");
  await see("4 reports");
  await fit();
  await p.setViewportSize({ width: 1440, height: 900 });
  await fit();
  assert.deepEqual(errors, []);
  console.log("Saved prevention counts and follow-up passed");
} catch (e) {
  console.log(errors, (await p.locator("body").innerText()).slice(-1650));
  throw e;
} finally {
  await browser.close();
}
