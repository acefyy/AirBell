import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
});
const desktop = process.env.AIRBELL_DESKTOP === "1";
const p = await browser.newPage({
  viewport: desktop ? { width: 1440, height: 900 } : { width: 390, height: 844 },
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
  await see("another 1,890 flagged minutes");
  if (!desktop) {
    await p.setViewportSize({ width: 320, height: 800 });
    await fit();
    const count = p.getByText("5,985", { exact: true });
    const lines = await count.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return range.getClientRects().length;
    });
    assert.equal(lines, 1, "The flagged minute total fits on one line");
    await p.setViewportSize({ width: 390, height: 844 });
  }
  await fit();
  const downloading = p.waitForEvent("download");
  await click("Download daily CSV");
  const csv = await readFile(await (await downloading).path(), "utf8");
  const published = await readFile(new URL("../docs/lahore-replay.csv", import.meta.url), "utf8");
  assert.deepEqual(csv.trim().split(/\r?\n/), published.trim().split(/\r?\n/));
  const rows = csv.trim().split(/\r?\n/).slice(1);
  assert.equal(rows.length, 65);
  assert.equal(rows.reduce((sum, row) => sum + Number(row.split(",")[6]), 0), 4095);
  await click("Nov");
  await see("Adding the hall for PE makes no difference");
  await p.getByText("Pause changes throughout November").click();
  await see("another 945 flagged minutes");
  await p.getByText("Pause changes throughout November").click();
  await click("Full season");
  await click("Inspect 2 Sep with indoor PE");
  await see("155 → 20 flagged outdoor minutes");
  await p.getByText("Main hall suitable for PE").click();
  await see("155 → 65 flagged outdoor minutes");
  console.log("Season comparison, daily CSV and drill-down passed");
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
  await see("1 of 15 claims");
  await fit();
  console.log("Learning passed");
  await p.goto(base + "/planner?demo");
  if (!desktop) await click("Menu");
  await click("Settings");
  const settings = p.getByRole("dialog", { name: "Settings" });
  await settings.getByRole("button", { name: "Schedule", exact: true }).click();
  const gym = settings.getByRole("grid", { name: "Weekly blocks for Gym" });
  await gym.getByRole("row", { name: "Tue" }).click();
  for (const day of ["15", "16"]) {
    await click("Gym unavailable on");
    await p.getByRole("dialog", { name: "Gym unavailable on" }).getByRole("gridcell").filter({ hasText: new RegExp("^" + day + "$") }).click();
    await click("Apply");
  }
  await click("Save settings");
  await see("Settings saved.");
  await click("Close settings");
  await p.reload();
  if (!desktop) await click("Menu");
  await click("Settings");
  await settings.getByRole("button", { name: "Schedule", exact: true }).click();
  await settings.getByRole("button", { name: "Clear unavailable date for Gym" }).waitFor();
  await settings.getByRole("button", { name: /^Remove .* for Gym$/ }).waitFor();
  assert.equal(await gym.getByRole("row", { name: "Tue" }).getAttribute("aria-selected"), "true");
  await click("Close settings");
  console.log("Room blocks saved and restored");
  await see("3 activities need review");
  const schedule = p.getByRole("grid", { name: "Outdoor schedule" });
  await schedule.getByText("Morning assembly", { exact: true }).waitFor();
  assert.equal(await schedule.getByText("Move to Main hall", {exact:true}).filter({visible:true}).count(),1);
  await p.getByRole("radio", {name:"Forecast",exact:true}).click();
  await see("Air quality forecast");
  assert.equal(await schedule.count(),0);
  await p.getByRole("radio", {name:"Find time",exact:true}).click();
  await see("Outdoor time finder");
  await fit();
  await p.getByRole("radio", {name:"Activities",exact:true}).click();
  await click("Preview day plan");
  const why = p.getByRole("dialog").getByText("Why this change?").first();
  await why.click();
  await see("Verify indoor air and suitability");
  await why.click();
  const hall = p.getByRole("dialog").getByText("Main hall", { exact: true });
  await hall.click();
  await see("65 fewer min");
  await fit();
  await click("Approve 2 changes");
  await see("1 still to review");
  await see("fell from 95 to 30 minutes");
  const partial = p.getByRole("grid", { name: "Updated schedule" });
  await partial.getByText("Awaiting review", {exact:true}).filter({visible:true}).waitFor();
  assert.equal(await partial.getByText("Move to Main hall", {exact:true}).count(), 0);
  await p.goto(base + "/planner?demo");
  await click("Preview day plan");
  await click("Approve 3 changes");
  await see("All reviews complete");
  await see("fell from 95 to 0 minutes");
  await p.getByRole("grid", { name: "Updated schedule" }).getByText("Moved to Main hall", {exact:true}).filter({visible:true}).waitFor();
  await p.evaluate(() => { window.print = () => { window.printed = true; }; });
  await click("Print daily brief");
  await p.waitForFunction(() => window.printed);
  if (desktop) await click("Overview");
  else {
    await click("Menu");
    await p.getByRole("dialog").getByRole("button", { name: "Overview" }).click();
  }
  await click("Prepare family notice");
  await click("Create notice");
  await click("Save draft");
  p.on("dialog", d => d.accept());
  await click("Publish");
  await p.getByRole("alertdialog").getByRole("button", { name: "Publish notice", exact: true }).click();
  const link = p.getByRole("link", { name: "View notice" });
  const url = await link.getAttribute("href");
  if (desktop) await click("Impact");
  else {
    await click("Menu");
    await p.getByRole("dialog").getByRole("button", { name: "Impact" }).click();
  }
  await p.getByText("Explore the Lahore replay", { exact: true }).click();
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
  const exporting = p.waitForEvent("download");
  await click("Download impact CSV");
  const report = await exporting;
  assert.equal(report.suggestedFilename(), "AirBell-demo-impact-month-2026-12-01.csv");
  const daily = (await readFile(await report.path(), "utf8")).split(/\r?\n/);
  assert.equal(daily.length, 5);
  assert.match(daily[1], /^2026-12-28,4,true,95,0,3,1,0,0,2,,,Approval$/);
  await p.reload();
  await see("Updated schedule");
  await click("View impact");
  await see("1 / 3 approved");
  await click("Cancelled");
  await see("1 cancelled");
  await click("Parent notices");
  await see("Needs review.");
  await click("Update notice");
  await click("Publish update");
  await p.getByRole("alertdialog").getByRole("button", { name: "Replace notice", exact: true }).click();
  await click("Copy link");
  assert.equal(await link.getAttribute("href"), url);
  const family = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await family.goto(url);
  await family.getByText("Cancelled", { exact: false }).first().waitFor();
  assert.equal(await family.getByText("This notice may be outdated.", { exact: false }).count(), 0);
  await family.close();
  await fit();
  console.log("Replay, monthly coverage, printing and revised family notice passed");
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
