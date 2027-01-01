import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
});
const p = await browser.newPage({
  baseURL: process.env.TEST_URL || "http://localhost:3000",
  viewport: { width: 390, height: 844 },
  permissions: ["clipboard-read", "clipboard-write"],
  reducedMotion: "reduce",
});
p.setDefaultTimeout(9000);
const button = (name) => p.getByRole("button", { name, exact: true }).first();
const click = (name) => button(name).click();
const see = (text) => p.getByText(text).first().waitFor();
try {
  await p.goto("/learn");
  await click("Classroom");
  await p.getByLabel("Class size").fill("10");
  await click("Start session");
  const field = p.getByLabel(/Votes for/);
  await field.fill("11");
  assert.ok(await button("Record votes").isDisabled());
  for (const [i, v] of [4, 6, 4, 10, 0, 10].entries()) {
    if (i === 3) await click("Try three new questions");
    await field.fill(String(v));
    await click("Record votes");
  }
  await see("Before 18 / 30 · After 30 / 30");
  await see("+40");
  await click("اردو");
  await p.locator('[lang="ur-PK"][dir=rtl]').waitFor({ state: "attached" });
  await p.locator("details summary").first().click();
  await click("لنک کاپی کریں");
  const link = await p.evaluate(() => navigator.clipboard.readText());
  assert.equal(new URL(link).search, "?card=clear-sky&lang=ur");
  await p.goto(link);
  await see("www.epa.gov");
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  console.log("Class results, Urdu direction and parent link passed");
  await p.goto("/planner?demo=respiratory");
  await click("Open prevention workflow");
  const observation = p.getByRole("button", { name: /Staff observation/ }).first();
  await observation.scrollIntoViewIfNeeded();
  await observation.focus();
  await observation.press("Enter");
  await p.getByRole("option", { name: "Breathing symptoms reported" }).click();
  const print = button("Print prevention summary");
  assert.ok(await print.isDisabled());
  await click("Save prevention check");
  await see("Saved for this day");
  await see("Viewing this day");
  assert.ok(await print.isEnabled());
  await p.emulateMedia({ media: "print" });
  const body = await p.locator("body").innerText();
  assert.match(body, /Saved readiness check/);
  assert.match(body, /Response pending/);
  assert.doesNotMatch(body, /Save prevention check/);
  await p.pdf({ format: "A4" });
  await p.emulateMedia({ media: "screen" });
  await p
    .getByText("School health lead notified or school response followed")
    .click();
  await click("Save prevention check");
  await see("No open reminders through");
  console.log("Print summary and reminder resolution passed");
} catch (error) {
  console.log((await p.locator("body").innerText()).slice(0, 850));
  throw error;
} finally {
  await browser.close();
}
