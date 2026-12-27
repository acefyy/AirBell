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
  for (const n of [320, 390, 768, 1024, 1440]) await snap("home", n);
  await p.getByText("Try demo").click();
  await see("Outdoor activities");
  for (const n of [320, 390, 768, 1024, 1440]) await snap("overview", n);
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
  console.log("Browser workflow passed");
} catch (e) {
  console.log((await p.locator("body").innerText()).slice(-600));
  throw e;
} finally {
  await browser.close();
}
