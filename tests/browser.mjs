import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const base = process.env.TEST_URL || "http://localhost:3000";
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
});
const p = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  permissions: ["clipboard-read", "clipboard-write"],
});
p.setDefaultTimeout(12000);
p.on("pageerror", (e) => console.log("page error", e.message));
p.on("dialog", (d) => d.accept());
p.on("response", async (r) => {
  if (r.status() >= 400 && r.url().includes("/api"))
    console.log(r.status(), (await r.text()).slice(0, 300));
});
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const see = (text) => p.getByText(text, { exact: false }).first().waitFor();
mkdirSync("screens", { recursive: true });
async function snap(name, width = 1440) {
  await p.setViewportSize({ width, height: 900 });
  await p.waitForTimeout(400);
  await p.screenshot({
    path: "screens/" + name + width + ".png",
    fullPage: true,
  });
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    name + width,
  );
}
try {
  await p.goto(base);
  const flight = p.locator(".pageFlight");
  const phaseChanges = await flight.evaluateHandle((scene) => {
    const phases = [];
    new MutationObserver(() =>
      phases.push(scene.dataset.phase || "idle"),
    ).observe(scene, {
      attributes: true,
      attributeFilter: ["data-phase"],
    });
    return phases;
  });
  for (const n of [320, 390, 768, 1024, 1440]) await snap("home", n);
  await click("Apply Morning assembly change");
  await see("30 fewer min");
  await click("Undo Morning assembly change");
  await click("After");
  await see("75 fewer min");
  const preview = p.locator("#preview");
  assert.match(await preview.innerText(), /Main hall/);
  assert.match(await preview.innerText(), /88 AQI/);
  await click("Before");
  assert.match(await preview.innerText(), /164 AQI/);
  await p.setViewportSize({ width: 390, height: 844 });
  await click("Open menu");
  await p
    .getByRole("navigation")
    .getByRole("link", { name: "How it works" })
    .click();
  await p.waitForURL("**/#how");
  await see("Hourly air quality");
  // Wait for smooth anchor navigation to settle before clicking the hourly chart.
  await p.locator("#how").evaluate(async (section) => {
    let previous = section.getBoundingClientRect().top;
    let stable = 0;
    while (stable < 4) {
      await new Promise(requestAnimationFrame);
      const top = section.getBoundingClientRect().top;
      stable = top === previous ? stable + 1 : 0;
      previous = top;
    }
  });
  await click("8:00 AM, 164 AQI");
  await see("Review outdoor activities.");
  await p.keyboard.press("ArrowRight");
  await see("9:00 AM · 142 AQI");
  await click("Next step");
  await click("Approve example");
  await click("Undo approval");
  await click("Previous step");
  await see("Hourly air quality");
  await p.getByRole("button", { name: /Choose a better time/ }).click();
  await see("The field is free");
  await p.getByRole("button", { name: /Tell families/ }).click();
  await see("Change to Grade 6 PE");
  await click("Copy notice");
  await see("Copied");
  await p.locator("summary").first().click();
  await see("AirBell uses hourly US AQI");
  await p.getByRole("link", { name: "Back to top" }).click();
  await p.waitForURL("**/#top");
  assert.deepEqual(
    await phaseChanges.jsonValue(),
    [],
    "Landing anchors stay on-page",
  );
  await p.getByText("Try demo").click();
  await see("Outdoor activities");
  await flight.waitFor({ state: "hidden" });
  assert.deepEqual(await phaseChanges.jsonValue(), [
    "entering",
    "holding",
    "leaving",
    "idle",
  ]);
  await phaseChanges.evaluate((phases) => (phases.length = 0));
  await click("Menu");
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "Timetable" })
    .click();
  await see("Daily agenda");
  await click("Menu");
  await p.getByRole("dialog").getByRole("button", { name: "Overview" }).click();
  await p.getByText("PM₁₀", { exact: true }).click();
  await see("Hourly concentration");
  await p.getByText("US AQI", { exact: true }).click();
  await click("Next");
  await see("Dec 29, 2026");
  await click("Demo day");
  await p.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await snap("overview", 320);
  await click("Dec 28, 2026");
  const calendar = p.getByRole("dialog", { name: "Selected date" });
  await calendar.waitFor();
  // Let the popover finish positioning before Playwright tries to scroll
  // the day into view. Page scrolling dismisses this non-modal calendar.
  await p.waitForTimeout(400);
  await calendar.getByText("30", { exact: true }).click();
  const bounds = await calendar.boundingBox();
  assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 320);
  await click("Apply");
  await see("Dec 30, 2026");
  await click("Demo day");
  for (const n of [390, 768, 1024, 1440]) await snap("overview", n);
  await click("Collapse sidebar");
  await click("Expand sidebar");
  await p.keyboard.press("Control+k");
  await p.getByPlaceholder("Search pages and activities").fill("football");
  await p
    .getByRole("menuitem")
    .filter({ hasText: "Football practice" })
    .click();
  assert.equal(
    await p.getByLabel("Activity name").inputValue(),
    "Football practice",
  );
  await p.keyboard.press("Escape");
  await p.getByRole("dialog").waitFor({ state: "hidden" });
  await click("Timetable");
  for (const n of [320, 390, 768, 1024, 1440]) await snap("week", n);
  await click("Add activity");
  await p.getByLabel("Activity name").fill("New event");
  await click("Save activity");
  await see("New event");
  await p.getByText("New event").first().click();
  await p.getByLabel("Activity name").fill("Edited event");
  await click("Save activity");
  await p.getByText("Edited event").first().click();
  await click("Duplicate");
  await click("Save activity");
  await p.getByText("Edited event copy").first().click();
  await click("Delete");
  await p.getByText("Edited event copy").waitFor({ state: "hidden" });
  await click("Import CSV");
  const csv = decodeURIComponent(
    (await p.getByText("Download CSV template").getAttribute("href")).split(
      ",",
    )[1],
  );
  await p.locator("input[type=file]").setInputFiles({
    name: "test.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  await click("Import activities");
  await see("Garden club");
  await p.locator("aside nav button").filter({ hasText: "Review" }).click();
  await snap("review");
  await click("Approve change");
  await see("Morning assembly · Approved");
  await click("Reject");
  await see("Edited event · Rejected");
  await click("Undo");
  await see("Edited event · Undone");
  await click("Impact");
  await snap("impact");
  await click("Notices");
  await click("Create notice");
  await click("Save draft");
  await click("Publish");
  await click("Copy link");
  const url = await p.evaluate(() => navigator.clipboard.readText());
  const pub = await browser.newPage();
  assert.equal((await pub.goto(url)).status(), 200);
  assert.ok(
    (await pub.locator("body").innerText()).includes("Morning assembly"),
  );
  await click("Unpublish");
  await see("Draft");
  assert.equal((await pub.reload()).status(), 404);
  assert.deepEqual(
    await phaseChanges.jsonValue(),
    [],
    "No transition inside the dashboard",
  );
  await p.emulateMedia({ reducedMotion: "reduce" });
  await click("Exit demo");
  await p.getByText("Try demo").waitFor();
  assert.deepEqual(
    await phaseChanges.jsonValue(),
    [],
    "Reduced motion skips the flight",
  );
  console.log("Browser workflow passed");
} catch (e) {
  console.log((await p.locator("body").innerText()).slice(-600));
  throw e;
} finally {
  await browser.close();
}
