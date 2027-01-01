import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
});
const p = await browser.newPage({
  baseURL: process.env.TEST_URL || "http://localhost:3000",
  reducedMotion: "reduce",
  viewport: { width: 1440, height: 960 },
});
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(8000);
const dialog = p.getByRole("dialog");
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const see = (text) =>
  dialog.getByText(text, { exact: false }).first().waitFor();
try {
  await mkdir("screens", { recursive: true });
  await p.goto("/planner?demo");
  await click("Plan my week");
  await see("435 → 0 flagged outdoor minutes");
  await see("13 proposed · 0 approved");
  for (const width of [1440, 768, 390, 320]) {
    await p.setViewportSize({ width, height: width > 768 ? 960 : 820 });
    await p.waitForTimeout(220);
    assert.ok(
      await dialog.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth &&
          el.getBoundingClientRect().right <= innerWidth,
      ),
    );
    await p.screenshot({ path: "screens/weekly-" + width + ".png" });
  }
  await click("Next week");
  await see("Waiting for forecast coverage");
  assert.equal(
    await dialog.getByText("Forecast unavailable", { exact: true }).count(),
    5,
  );
  await click("This week");
  await click("Review Mon, 28 Dec");
  await see("95 fewer min");
  await dialog.getByText("Main hall", { exact: true }).click();
  await see("65 fewer min");
  await click("Back to week");
  await see("13 proposed · 0 approved");
  await click("Review Tue, 29 Dec");
  await see("95 fewer min");
  await click("Approve 3 changes");
  await see("Tuesday, 29 Dec updated");
  await see("340 → 0 flagged outdoor minutes");
  await see("10 proposed · 3 approved");
  await click("Review Mon, 28 Dec");
  await see("95 fewer min");
  await click("Back to week");
  await click("Open Tue, 29 Dec");
  await p.getByText("All reviews complete").first().waitFor();
  await p.setViewportSize({ width: 1440, height: 960 });
  await p.reload();
  await click("Timetable");
  await p
    .getByRole("radiogroup", { name: "Timetable view" })
    .getByRole("radio", { name: "Week", exact: true })
    .click();
  await click("Plan my week");
  await see("10 proposed · 3 approved");
  await click("Review Mon, 28 Dec");
  await dialog.getByText("Main hall", { exact: true }).click();
  await click("Approve 2 changes");
  await see("Monday, 28 Dec updated");
  await see("275 → 30 flagged outdoor minutes");
  await see("7 proposed · 5 approved");
  await see("Excluded for this preview · Main hall");
  await click("Review Mon, 28 Dec");
  await dialog.getByText("Main hall", { exact: true }).click();
  await see("30 fewer min");
  await click("Back to week");
  await click("Done");
  assert.deepEqual(errors, []);
  console.log(
    "Weekly planning, forecast gaps, mobile checks, partial approvals and reload passed",
  );
} catch (e) {
  console.log(errors, (await p.locator("body").innerText()).slice(-850));
  throw e;
} finally {
  await browser.close();
}
