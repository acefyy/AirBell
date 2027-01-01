import { chromium } from "playwright";
import { readFile, mkdir } from "node:fs/promises";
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
p.setDefaultTimeout(9000);
const click = (name) => p.getByRole("button", { name, exact: true }).click();
const see = (text) => p.getByText(text, { exact: false }).first().waitFor();
const fill = (label, value) => p.getByLabel(label, { exact: true }).fill(value);
try {
  await p.goto("/replay");
  await click("School simulator");
  await see("58.4% fewer flagged minutes");
  await mkdir("screens", { recursive: true });
  const panel = p
    .locator("article")
    .filter({ hasText: "School impact simulator" })
    .first();
  await panel.screenshot({ path: "screens/simulator-desktop.png" });
  await fill("Hall capacity", "179");
  await see("fewer flagged participant-minutes");
  await p.getByText("Group sizes and activity lengths").click();
  await fill("Assembly people", "179");
  await see("58.4% fewer flagged minutes");
  await fill("Recess minutes", "46");
  await see("Recess needs");
  assert.ok(
    await p
      .getByRole("button", { name: "Download simulation CSV" })
      .isDisabled(),
  );
  await fill("Recess minutes", "30");
  await fill("Review at US AQI", "90");
  await fill("Closes (PKT)", "16:00");
  await click("Nov");
  await see("No reduction in flagged minutes");
  await p.getByText("Pause changes throughout November").click();
  await see("fewer flagged participant-minutes");
  const downloading = p.waitForEvent("download");
  await click("Download simulation CSV");
  const file = await downloading;
  const lines = (await readFile(await file.path(), "utf8")).split(/\r?\n/);
  assert.equal(lines.length, 22);
  assert.match(
    lines[1],
    /^2024-11-01,false,.*07:00,16:00,90,true,179,true,30,179,30,30,45,40,30,30,60$/,
  );
  for (const width of [768, 390, 320]) {
    await p.setViewportSize({ width, height: 850 });
    await p.waitForTimeout(180);
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      String(width),
    );
    if (width === 320)
      await panel.screenshot({ path: "screens/simulator-mobile.png" });
  }
  await click("Standard replay");
  await click("School simulator");
  assert.equal(await p.getByLabel("Recess minutes").inputValue(), "30");
  await click("Reset school");
  await click("Full season");
  await p.getByText("Pause changes throughout November").click();
  await see("58.4% fewer flagged minutes");
  await p.getByText("Hall for assembly", { exact: true }).click();
  await p.getByText("Gym for football", { exact: true }).click();
  await see("9,825 min");
  await p.getByText("Allow time changes for PE", { exact: false }).click();
  await see("No reduction in flagged minutes");
  assert.deepEqual(errors, []);
  console.log("Simulator checks passed");
} catch (e) {
  console.log(errors, (await p.locator("body").innerText()).slice(0, 1050));
  throw e;
} finally {
  await browser.close();
}
