import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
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
  for (const [path, heading] of [
    ["/privacy", "Privacy policy"],
    ["/terms", "Terms of use"],
    ["/support", "Support"],
  ]) {
    assert.equal((await p.goto(base + path)).status(), 200);
    await p.getByRole("heading", { name: heading, exact: true }).waitFor();
  }
  const initial = await p.goto(base);
  assert.match(await initial.text(), /data-phase="launching"/);
  const flight = p.locator(".pageFlight");
  await flight.waitFor({ state: "hidden" });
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
    .getByRole("navigation", { name: "Main" })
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
  const footer = p.getByRole("contentinfo");
  const destinations = await footer
    .getByRole("link")
    .evaluateAll((links) => links.map((a) => a.getAttribute("href")));
  for (const href of [
    "#preview",
    "#how",
    "#faq",
    "/privacy",
    "/terms",
    "/support",
    "/planner?signup",
    "/planner?signin",
    "/planner?demo",
  ])
    assert.ok(destinations.includes(href), href);
  await footer.getByRole("link", { name: "Back to top" }).click();
  await p.waitForURL("**/#top");
  assert.deepEqual(
    await phaseChanges.jsonValue(),
    [],
    "Landing anchors stay on-page",
  );
  await p.getByText("Try demo").click();
  await p.getByRole("region",{name:"Demo workspace"}).waitFor();
  await flight.waitFor({ state: "hidden" });
  await see("Outdoor activities");
  assert.equal(await p.getByRole("region",{name:"Demo workspace"}).count(),1);
  assert.equal(await p.getByRole("button",{name:"Exit demo",exact:true}).count(),1);
  assert.equal(await p.getByRole("button",{name:"Help & FAQ",exact:true}).count(),0);
  await click("Notifications");
  await p.getByRole("dialog",{name:"Notifications"}).getByText("Outdoor activities to review").waitFor();
  await p.waitForFunction(()=>document.activeElement?.closest('[role="dialog"]'));
  await p.keyboard.press("Escape");
  await p.getByRole("dialog",{name:"Notifications"}).waitFor({state:"hidden"});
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
  await p.getByRole("grid", { name: "Daily agenda" }).waitFor();
  await snap("day", 320);
  await p.getByRole("radio", { name: "Month", exact: true }).click();
  await p.getByRole("heading", { name: "December 2026" }).waitFor();
  await p.getByRole("button", { name: "See 6 activities on Monday, December 28, 2026" }).click();
  await p.getByRole("dialog", { name: "Activities" }).waitFor();
  await p.keyboard.press("Escape");
  await p.getByRole("dialog").waitFor({ state: "hidden" });
  await p.getByRole("button", { name: "Select Tuesday, December 29, 2026" }).click();
  await p.getByRole("heading", { name: "Tuesday, December 29" }).waitFor();
  await click("Add for this day");
  await snap("add-activity", 320);
  const editor = p.getByRole("dialog", { name: "Add activity" });
  assert.ok(await editor.getByRole("button", { name: "Save activity" }).evaluate(
    (button) => button.getBoundingClientRect().bottom <= window.innerHeight,
  ));
  assert.equal(await p.getByLabel("First date", { exact: true }).inputValue(), "2026-12-29");
  await p.keyboard.press("Escape");
  await p.getByRole("dialog").waitFor({ state: "hidden" });
  await click("Open day agenda");
  await see("Daily agenda");
  const settings = p.getByRole("dialog", { name: "Settings", exact: true });
  const settingsSection = (name) =>
    settings.getByRole("button", { name, exact: true }).click();
  const schoolName = settings.getByLabel("School name", { exact: true });
  await click("Menu");
  await p.getByRole("dialog", { name: "Menu", exact: true })
    .getByRole("button", { name: "Settings", exact: true }).click();
  await settings.waitFor();
  await snap("settings", 320);
  const initialSchoolName = await schoolName.inputValue();
  await schoolName.fill(initialSchoolName + " Test");
  await settingsSection("Schedule");
  await settings.getByRole("grid", { name: "Teaching days" }).waitFor();
  await settingsSection("Air quality");
  await settings.getByLabel("Precaution review threshold (optional)").waitFor();
  await settingsSection("School profile");
  assert.equal(await schoolName.inputValue(), initialSchoolName + " Test");
  await settingsSection("Save settings");
  await settings.getByRole("status").filter({ hasText: "Settings saved." }).waitFor();
  await settingsSection("Close settings");
  await settings.waitFor({ state: "hidden" });
  await see("Daily agenda");
  await see("Dec 29, 2026");
  await click("Menu");
  await p.getByRole("dialog").getByRole("button", { name: "Overview" }).click();
  await click("Reset date");
  await p.getByRole("radio", { name: "Forecast", exact: true }).click();
  await p.getByText("PM₁₀", { exact: true }).click();
  await see("Hourly concentration");
  await p.getByText("US AQI", { exact: true }).click();
  await click("Next");
  await see("Dec 29, 2026");
  await see("Air quality forecast");
  await p.getByRole("radio", { name: "Activities", exact: true }).click();
  await click("Reset date");
  await p.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await snap("overview", 320);
  await click("Selected date, Dec 28, 2026");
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
  await click("Reset date");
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
    await p.getByLabel("Activity name", { exact: true }).inputValue(),
    "Football practice",
  );
  await p.keyboard.press("Escape");
  await p.getByRole("dialog").waitFor({ state: "hidden" });
  await click("Timetable");
  const settingsTrigger = p.getByRole("button", { name: "Settings", exact: true });
  await settingsTrigger.click();
  await settings.waitFor();
  assert.equal(await schoolName.inputValue(), initialSchoolName + " Test");
  await schoolName.fill(initialSchoolName);
  await settingsSection("Save settings");
  await settings.getByRole("status").filter({ hasText: "Settings saved." }).waitFor();
  await settings.getByRole("button", { name: "Close settings", exact: true }).focus();
  await p.keyboard.press("Escape");
  await settings.waitFor({ state: "hidden" });
  assert.ok(await settingsTrigger.evaluate((trigger) => document.activeElement === trigger));
  const views = p.getByRole("radiogroup", { name: "Timetable view" });
  const view = (name) => views.getByRole("radio", { name, exact: true }).click();
  const filter = async (name) => {
    await p.getByRole("button", { name: /Show activities/ }).click();
    await p.getByRole("listbox").evaluate(async (list) => {
      const popup = list.closest("[data-placement]") ?? list;
      await Promise.allSettled(popup.getAnimations({ subtree: true }).map((a) => a.finished));
    });
    await p.getByRole("option", { name: name === "All" ? "All activities" : name, exact: true }).click();
    await p.locator('[role="listbox"]').waitFor({ state: "detached" });
  };
  await view("Month");
  for (const n of [320, 390, 768, 1024, 1440]) await snap("month", n);
  const month = (name) => p.getByRole("grid", { name, exact: true });
  assert.equal(await month("December 2026").getByRole("columnheader").count(), 7);
  assert.equal(await month("December 2026").locator("tbody td").count(), 35);
  assert.equal(await month("December 2026").locator("[data-adjacent]").count(), 4);
  const dateCell = (table, date) => month(table).locator("tbody td").filter({
    has: p.getByRole("button", { name: `Select ${date}`, exact: true }),
  });
  const dec28 = dateCell("December 2026", "Monday, December 28, 2026");
  const selected = p.getByRole("grid", { name: "Selected day" });
  await filter("Indoor");
  await selected.getByRole("button", { name: /Science lab.*Indoor/ }).waitFor();
  assert.equal(await selected.getByText("Morning assembly").count(), 0);
  await dec28.getByRole("button", { name: /^See 2 activities/ }).waitFor();
  await filter("Outdoor");
  await dec28.getByRole("button", { name: /^See 4 activities/ }).click();
  const list = p.getByRole("dialog", { name: "Activities" });
  assert.equal(await list.locator(".bui-table tbody tr").count(), 4);
  await p.keyboard.press("Escape");
  await list.waitFor({ state: "hidden" });
  await filter("Needs review");
  await selected.getByText("Morning assembly").waitFor();
  await selected.getByText("Needs review").filter({visible:true}).first().waitFor();
  assert.equal(await selected.getByText("Science lab").count(), 0);
  await filter("All");
  await click("Previous");
  await month("November 2026").waitFor();
  await see("No activities scheduled this month.");
  await click("Next");
  await month("December 2026").waitFor();
  await click("Selected date, Dec 28, 2026");
  await calendar.waitFor();
  await p.waitForTimeout(350);
  await calendar.getByText("31", { exact: true }).click();
  await click("Apply");
  await p.getByRole("button", { name: "Selected date, Dec 31, 2026", exact: true }).waitFor();
  await click("Next");
  await month("January 2027").waitFor();
  await p.getByRole("button", { name: "Selected date, Jan 31, 2027", exact: true }).waitFor();
  const jan4 = dateCell("January 2027", "Monday, January 4, 2027");
  await jan4.getByRole("button", { name: "Select Monday, January 4, 2027" }).click();
  await click("Add for this day");
  assert.equal(await p.getByLabel("First date", { exact: true }).inputValue(), "2027-01-04");
  await p.keyboard.press("Escape");
  await p.getByRole("dialog").waitFor({ state: "hidden" });
  const overflow = jan4.getByRole("button", { name: /^See 6 activities/ });
  await overflow.focus();
  await p.keyboard.press("Enter");
  await list.waitFor();
  assert.equal(await list.locator(".bui-table tbody tr").count(), 6);
  await p.waitForFunction(() => document.activeElement?.closest('[role="dialog"]'));
  await p.keyboard.press("Escape");
  await list.waitFor({ state: "hidden" });
  assert.ok(await overflow.evaluate((button) => document.activeElement === button));
  await overflow.click();
  await list.getByRole("button", { name: /Football practice.*Unknown AQI/ }).click();
  const details = p.getByRole("dialog", { name: "Football practice" });
  assert.match(await details.innerText(), /Weekly on Monday/);
  assert.match(await details.innerText(), /Unknown AQI · Needs review/);
  await details.getByRole("button", { name: "Edit activity" }).click();
  assert.equal(await p.getByLabel("First date", { exact: true }).inputValue(), "2026-12-28");
  await p.getByLabel("Activity name", { exact: true }).fill("Football skills practice");
  await click("Save activity");
  await p.getByRole("dialog").waitFor({ state: "hidden" });
  await overflow.click();
  await list.getByRole("button", { name: /Football skills practice/ }).waitFor();
  await p.keyboard.press("Escape");
  await list.waitFor({ state: "hidden" });
  await click("Reset date");
  await dec28.getByRole("button", { name: /^See 6 activities/ }).click();
  await list.getByRole("button", { name: /Football skills practice/ }).waitFor();
  await p.keyboard.press("Escape");
  await list.waitFor({ state: "hidden" });
  await view("Week");
  for (const n of [320, 390, 768, 1024, 1440]) await snap("week", n);
  for (const [label, count] of [
    ["Needs review", 13],
    ["Indoor", 10],
    ["Outdoor", 20],
    ["All", 30],
  ]) {
    await filter(label);
    assert.equal(await p.locator("main .bui-table tbody tr").count(), count);
  }
  await p
    .getByRole("button", { name: "Open daily agenda for Tuesday 29 Dec" })
    .click();
  await see("Daily agenda");
  await see("Dec 29, 2026");
  await click("Reset date");
  await view("Week");
  await click("Add activity");
  await p.getByLabel("Activity name", { exact: true }).fill("New event");
  await editor.getByText("Staff, group and notes").click();
  await editor.getByLabel("Private notes").fill("Bring cones");
  await editor.getByText("Staff, group and notes").click();
  await click("Save activity");
  await see("New event");
  await p.getByText("New event").first().click();
  const editDialog = p.getByRole("dialog", { name: "Edit activity" });
  await editDialog.getByText("Staff, group and notes").click();
  assert.equal(await editDialog.getByLabel("Private notes").inputValue(), "Bring cones");
  await p.getByLabel("Activity name", { exact: true }).fill("Edited event");
  await click("Save activity");
  await p.getByText("Edited event").first().click();
  await click("Duplicate");
  await click("Save activity");
  await p.getByText("Edited event copy").first().click();
  await click("Delete");
  await p.getByRole("alertdialog").getByRole("button", { name: "Delete activity", exact: true }).click();
  await p.getByText("Edited event copy").waitFor({ state: "hidden" });
  await click("Import CSV");
  const csv = decodeURIComponent(
    (await p.getByRole("link", { name: "Download CSV template" }).getAttribute("href")).split(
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
  for (const n of [320, 390, 768, 1024, 1440]) await snap("review", n);
  await click("Review Morning assembly");
  await click("Approve change");
  await see("Morning assembly · Approved");
  await click("Review Edited event");
  await click("Reject");
  await see("Edited event · Rejected");
  await click("Undo");
  await see("Edited event · Undone");
  await click("Impact");
  await snap("impact");
  await click("Notices");
  await click("Create notice");
  await click("Preview notice");
  await p.getByRole("dialog").getByRole("heading", {name:"What changed?"}).waitFor();
  await click("Back to editor");
  assert.equal(
    await p
      .getByRole("dialog")
      .getByLabel("Translated message", { exact: true })
      .count(),
    0,
  );
  await click("Save draft");
  await click("Publish");
  await p.getByRole("alertdialog").getByRole("button", { name: "Publish notice", exact: true }).click();
  await click("Copy link");
  const url = await p.evaluate(() => navigator.clipboard.readText());
  const whatsapp = p.getByRole("link", { name: "WhatsApp" });
  assert.equal(
    await whatsapp.getAttribute("href"),
    "https://wa.me/?text=" + encodeURIComponent(url),
  );
  const pub = await browser.newPage();
  assert.equal((await pub.goto(url)).status(), 200);
  assert.ok(
    (await pub.locator("body").innerText()).includes("Morning assembly"),
  );
  assert.equal(
    await pub.getByRole("radiogroup", { name: "Notice language" }).count(),
    0,
  );
  await pub.goto(url + "?lang=ur");
  await pub
    .getByRole("heading", { name: "Why did the plan change?" })
    .waitFor();
  await click("Unpublish");
  await p.getByRole("alertdialog").getByRole("button", { name: "Remove public access", exact: true }).click();
  await p.getByText("Draft", { exact: true }).waitFor();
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
  // Start a fresh fictional school for the coordinated planner.
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto(base + "/planner?demo");
  await click("Preview day plan");
  const dialog = p.getByRole("dialog");
  await dialog.getByText("95 fewer min").waitFor();
  await dialog.getByRole("grid", { name: "Proposed changes" }).waitFor();
  await snap("plan", 390);
  await dialog.getByText("How the minutes are calculated").click();
  await dialog.getByText("7,550 fewer participant-minutes").waitFor();
  await dialog.getByText("Grade 6 PE", { exact: true }).click();
  await dialog.getByText("50 fewer min").waitFor();
  await dialog.getByText("12:00–12:20", { exact: false }).waitFor();
  await click("Approve 2 changes");
  await see("2 changes approved for this day");
  await see("1 still to review");
  await p.emulateMedia({ reducedMotion: "no-preference" });
  const delayWorkspace = async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 3500));
    await route.continue();
  };
  await p.route("**/api/workspace", delayWorkspace);
  await Promise.all([
    p.waitForRequest("**/api/workspace"),
    p.reload({ waitUntil: "domcontentloaded" }),
  ]);
  assert.equal(await flight.getAttribute("data-phase"), "launching");
  await p.waitForTimeout(2400);
  assert.equal(await flight.getAttribute("data-phase"), "launching");
  await see("2 changes approved for this day");
  await flight.waitFor({ state: "hidden" });
  await p.unroute("**/api/workspace", delayWorkspace);
  await p.emulateMedia({ reducedMotion: "reduce" });
  await click("View impact");
  await see("50 activity minutes preserved");
  await p.setViewportSize({ width: 1440, height: 900 });
  await click("Daily brief");
  await click("Preview email");
  await p.getByRole("dialog", {name:"Morning email preview"}).getByText("Preview only. Opening this does not send an email.").waitFor();
  await click("Done");
  await see("Previously 07:30");
  const download = p.waitForEvent("download");
  await click("Download calendar");
  const file = await download;
  assert.equal(file.suggestedFilename(), "AirBell-2026-12-28.ics");
  const ics = readFileSync(await file.path(), "utf8");
  assert.match(ics, /LOCATION:Main hall/);
  assert.match(ics, /STATUS:TENTATIVE/);
  assert.doesNotMatch(ics, /School team/);
  await p.emulateMedia({ media: "print" });
  assert.equal(await p.getByRole("navigation").count(), 0);
  const brief = await p.pdf({
    format: "A4",
    path: "screens/AirBell-staff-brief.pdf",
  });
  assert.equal(
    brief.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length,
    1,
    "The six-activity demo should fit on one printed page",
  );
  await p.emulateMedia({ media: "screen" });
  await snap("brief", 320);
  await snap("brief", 1440);
  await click("Impact");
  await click("Parent notices");
  await click("Create notice");
  const message = await dialog
    .getByRole("textbox", { name: /Public message/ })
    .inputValue();
  assert.match(message, /Morning assembly/);
  assert.match(message, /12:00–12:20/);
  assert.doesNotMatch(message, /Grade 6 PE|School team/);
  await click("Save draft");
  await click("Publish");
  await p.getByRole("alertdialog").getByRole("button", { name: "Publish notice", exact: true }).click();
  await p.getByText("Published", { exact: true }).filter({visible:true}).first().waitFor();
  const publicNotice = await p
    .getByRole("link", { name: "View notice" })
    .getAttribute("href");
  await click("Next");
  await see("No changes for this day");
  await click("Reset date");
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.locator("aside nav button").filter({ hasText: "Review" }).click();
  await click("Undo");
  await click("Notifications");
  await click("Check notices");
  await see("This link is still public");
  assert.equal(await whatsapp.count(), 0);
  assert.equal((await pub.goto(publicNotice)).status(), 200);
  await pub
    .getByText("This notice may be outdated.", { exact: false })
    .waitFor();
  assert.equal(await p.getByRole("button", { name: "Copy link" }).count(), 0);
  await click("Update notice");
  await click("Publish update");
  await p.getByRole("alertdialog").getByRole("button", { name: "Replace notice", exact: true }).click();
  await click("Copy link");
  assert.equal(await p.getByRole("link", { name: "View notice" }).getAttribute("href"), publicNotice);
  await pub.reload();
  assert.equal(await pub.getByText("This notice may be outdated.", { exact: false }).count(), 0);
  await click("Unpublish");
  await p.getByRole("alertdialog").getByRole("button", { name: "Remove public access", exact: true }).click();
  await p.getByText("Draft",{exact:true}).first().waitFor();
  await click("Overview");
  await p.getByRole("radio", { name: "Find time", exact: true }).click();
  await p.getByText("45 min", { exact: true }).first().click();
  await click("Add activity on Tue, 29 Dec at 14:00");
  assert.equal(await p.getByLabel("First date").inputValue(), "2026-12-29");
  assert.equal(
    await p.getByLabel("Starts", { exact: true }).inputValue(),
    "14:00",
  );
  assert.equal(
    await p.getByLabel("Ends", { exact: true }).inputValue(),
    "14:45",
  );
  await p.getByLabel("Activity name", { exact: true }).fill("Garden science");
  await click("Save activity");
  await see("Dec 29, 2026");
  await see("Garden science");
  await p.goto(base);
  await p.goto(base + "/planner?demo=no-indoor");
  await p
    .getByRole("heading", { name: "No indoor rooms", exact: true })
    .waitFor();
  await click("Preview day plan");
  await dialog.getByText("65 fewer min", { exact: true }).waitFor();
  await dialog.getByText("How the minutes are calculated").click();
  await dialog.locator("dl").getByText("30 min", { exact: true }).waitFor();

  await p.goto(base);
  await p.getByRole("link", { name: "Try respiratory prevention" }).click();
  await p
    .getByRole("heading", { name: "Respiratory prevention", exact: true })
    .waitFor();
  await click("Preview day plan");
  await dialog.getByText("115 fewer min", { exact: true }).waitFor();
  await dialog.getByText("How the minutes are calculated").click();
  await dialog.getByText(/115 activity minutes preserved/).waitFor();
  await dialog.getByText(/20 min retained · Activity room/).waitFor();
  await dialog
    .getByRole("checkbox", { name: "Outdoor skills club" })
    .waitFor();
  assert.equal(
    await dialog
      .getByRole("checkbox", { name: "Outdoor games club" })
      .count(),
    0,
  );
  await click("Approve 4 changes");
  await see("4 changes approved for this day");
  await click("Open prevention workflow");
  await p.getByText("Checked forecast and applicable local guidance").click();
  await p.getByRole("button",{name:"Staff observation"}).click();
  await p.getByRole("option",{name:"Breathing symptoms reported"}).click();
  await click("Save prevention check");
  await see("Saved for this day");
  await see("Follow-up needed");
  await see("More days with reports");
  await p.getByText("School health lead notified or school response followed").click();
  await click("Save prevention check");
  await see("Follow-up recorded");
  await click("Next");
  await p.getByText("Changes require saving").waitFor();
  await click("Previous");
  await see("Saved for this day");
  await see("Follow-up recorded");
  await click("Overview");
  await click("View impact");
  await see("20 of 20 min retained");
  await click("Timetable");
  await view("Month");
  await filter("Extra precautions");
  await selected.getByRole("button", { name: /Outdoor skills club.*Indoor/ }).first().waitFor();
  assert.equal(await selected.getByRole("button",{name:/Outdoor games club/}).count(),0);
  await click("Impact");
  await click("Parent notices");
  await click("Create notice");
  const addLanguage = async (name) => {
    await dialog.getByRole("button", { name: "Add translation" }).click();
    await p.getByRole("option", { name, exact: true }).click();
    await dialog
      .getByRole("textbox", { name: "Translated message", exact: true })
      .waitFor();
  };
  await addLanguage("Urdu");
  const urdu = dialog.getByRole("textbox", {
    name: "Translated message",
    exact: true,
  });
  const added = "براہ کرم اسکول کی ہدایات دیکھیں۔";
  await urdu.fill((await urdu.inputValue()) + "\n\n" + added);
  await addLanguage("Spanish");
  assert.match(await urdu.inputValue(), /pronóstico de calidad del aire/);
  await click("Save draft");
  await click("Publish");
  await p.getByRole("alertdialog").getByRole("button", { name: "Publish notice", exact: true }).click();
  const bilingualUrl = await p
    .getByRole("link", { name: "View notice" })
    .getAttribute("href");
  const urduUrl = bilingualUrl + "?lang=ur";
  await pub.setViewportSize({ width: 390, height: 844 });
  assert.equal((await pub.goto(bilingualUrl)).status(), 200);
  await pub
    .getByRole("heading", { name: "Why did the plan change?" })
    .waitFor();
  await pub.getByRole("radio", { name: "اردو" }).click();
  await pub.waitForURL(urduUrl);
  await pub.getByRole("heading", { name: "شیڈول کیوں بدلا؟" }).waitFor();
  assert.equal(
    await pub.locator(".familyNoticeContent").getAttribute("dir"),
    "rtl",
  );
  await pub.locator(".familyExplanation summary").click();
  assert.match(await pub.locator("main").innerText(), /75 US AQI/);
  assert.match(await pub.locator("main").innerText(), /88 US AQI/);
  await pub.getByText(added, { exact: false }).waitFor();
  await pub.reload();
  await pub.getByRole("heading", { name: "شیڈول کیوں بدلا؟" }).waitFor();
  assert.equal(
    await pub.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  await pub.screenshot({
    path: "screens/respiratory-family-urdu.png",
    fullPage: true,
  });
  await pub.getByRole("radio", { name: "Español" }).click();
  await pub
    .getByRole("heading", { name: "¿Por qué cambió el horario?" })
    .waitFor();
  assert.equal(
    await pub.locator(".familyNoticeContent").getAttribute("dir"),
    "ltr",
  );
  await pub.reload();
  await pub
    .getByRole("heading", { name: "¿Por qué cambió el horario?" })
    .waitFor();
  await pub.getByRole("radio", { name: "English" }).click();
  await pub
    .getByRole("heading", { name: "Why did the plan change?" })
    .waitFor();
  const disclosure = pub.locator(".familyExplanation");
  if (!(await disclosure.evaluate(el=>el.open))) await disclosure.locator("summary").click();
  await disclosure.getByRole("button",{name:"True",exact:true}).first().click();
  await disclosure.getByText("Try again",{exact:false}).waitFor();
  for(const [i,answer] of ["False","True","False"].entries()){
    await disclosure.getByRole("button",{name:answer,exact:true}).nth(i).click();
  }
  await disclosure.getByText("3 / 3",{exact:true}).waitFor();
  await pub.screenshot({
    path: "screens/respiratory-family-english.png",
    fullPage: true,
  });
  console.log("Browser workflow and coordinated day plan passed");
} catch (e) {
  console.log((await p.locator("body").innerText()).slice(-600));
  throw e;
} finally {
  await browser.close();
}
