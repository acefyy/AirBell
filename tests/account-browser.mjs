import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
});
const baseURL = process.env.TEST_URL || "http://localhost:3000";
const p = await browser.newPage({
  baseURL,
  viewport: { width: 390, height: 844 },
  timezoneId: "Asia/Karachi",
  geolocation: { latitude: 31.52, longitude: 74.36 },
});
p.setDefaultTimeout(10000);
p.setDefaultNavigationTimeout(60000);
const click = (name) => p.getByRole("button", { name, exact: true }).click();
// Local browser and API tests use the same rate-limited loopback address.
async function submit(name) {
  const pending = p.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().includes("/api/auth/"),
  );
  await click(name);
  const response = await pending;
  if (response.status() === 429) {
    const delay = Number(response.headers()["x-retry-after"] || 60);
    await p.waitForTimeout((delay + 1) * 1000);
    await click(name);
  }
}
const fill = (label, value) => p.getByLabel(label, { exact: true }).fill(value);
const see = (label) => p.getByText(label, { exact: true }).first().waitFor();
const link = (name) => p.getByRole("link", { name, exact: true }).click();
const email = randomUUID() + "@example.org";
const id = createHash("sha256").update(email).digest("hex");
async function openMail(kind) {
  const message = JSON.parse(
    await readFile(".local/mail/" + kind + "-" + id + ".json", "utf8"),
  );
  await p.goto(message.url);
}
const original = randomUUID(),
  next = randomUUID();
try {
  const session = await p.request.get("/api/auth/get-session");
  assert.equal(
    session.headers()["x-airbell-mail"],
    "preview",
    "Use local mail preview for this test",
  );
  await p.goto("/planner?signup");
  await fill("Your name", "Local staff");
  await fill("Email", email);
  await fill("Password", original);
  await click("Show password");
  await click("Hide password");
  await submit("Create account");
  await see("Check your inbox");
  await submit("Resend link");
  await see("Request received. Check your spam folder too.");
  await openMail("verify");
  await see("Email verified. Sign in to continue.");
  await fill("Email", email);
  await fill("Password", original);
  await submit("Sign in");
  await see("Set up your school");
  for (const label of [
    "Town or city",
    "Latitude",
    "Longitude",
    "Timezone (IANA)",
  ])
    assert.equal(await p.getByLabel(label, { exact: true }).inputValue(), "");
  await click("Sign out");
  await see("Try demo");
  await p.locator("header").getByRole("link", { name: "Sign in" }).click();
  await link("Forgot password?");
  await see("Forgot your password?");
  await fill("Email", email);
  await submit("Send reset link");
  await see("Check your inbox");
  await openMail("reset");
  await fill("New password", next);
  await fill("Confirm new password", original);
  await click("Save new password");
  await see("The passwords do not match.");
  await fill("Confirm new password", next);
  await click("Save new password");
  await see("Password updated. Sign in with your new password.");
  await fill("Email", email);
  await fill("Password", next);
  await submit("Sign in");
  await see("Set up your school");
  await p.getByText("Joining as a teacher?", { exact: true }).click();
  await p.getByRole("button", { name: "Copy account ID" }).waitFor();
  await p.getByText("Joining as a teacher?", { exact: true }).click();
  await p.context().grantPermissions(["geolocation"]);
  await click("Use my location");
  await p
    .getByText("Coordinates and timezone filled from this device.", {
      exact: false,
    })
    .waitFor();
  assert.equal(
    await p.getByLabel("Latitude", { exact: true }).inputValue(),
    "31.52",
  );
  assert.equal(
    await p.getByLabel("Longitude", { exact: true }).inputValue(),
    "74.36",
  );
  assert.equal(
    await p.getByLabel("Timezone (IANA)", { exact: true }).inputValue(),
    "Asia/Karachi",
  );
  await p.route("**/api/places?*", (route) =>
    route.fulfill({
      json: [
        {
          name: "Lahore",
          admin1: "Punjab",
          country: "Pakistan",
          latitude: 31.55,
          longitude: 74.34,
          timezone: "Asia/Karachi",
        },
      ],
    }),
  );
  await fill("School name", "Willow Grove Test School");
  await fill("Town or city", "Lahore");
  await click("Find location");
  await p.getByRole("button", { name: /Matching locations/ }).click();
  await p.getByRole("option", { name: "Lahore, Punjab, Pakistan" }).click();
  assert.equal(
    await p.getByLabel("Latitude", { exact: true }).inputValue(),
    "31.55",
  );
  await p.getByRole("grid", { name: "Teaching days" }).getByRole("row", { name: "Sat" }).click();
  await fill("Indoor spaces (optional)", "Gym");
  await fill("Gym capacity", "30");
  await click("Gym unavailable on");
  const calendar = p.getByRole("dialog", { name: "Gym unavailable on" });
  await calendar.getByRole("gridcell").filter({ hasText: /^15$/ }).click();
  await click("Apply");
  await p
    .getByRole("button", { name: "Clear unavailable date for Gym" })
    .waitFor();
  await click("Gym unavailable on");
  await calendar.getByRole("gridcell").filter({ hasText: /^16$/ }).click();
  await click("Apply");
  await p.getByRole("grid", { name: "Weekly blocks for Gym" }).getByRole("row", { name: "Tue" }).click();
  const saving = p.waitForResponse(
    (r) =>
      r.url().endsWith("/api/workspace") &&
      r.request().postDataJSON()?.op === "profile",
  );
  await click("Create school");
  const created = await saving;
  assert.equal(created.ok(), true);
  const { w } = await created.json();
  assert.equal(w.school.name, "Willow Grove Test School");
  assert.equal(w.school.city, "Lahore");
  assert.ok(w.school.days.includes(6));
  assert.equal(w.school.roomLimits[0].capacity, 30);
  assert.match(w.school.roomLimits[0].unavailable, /-15$/);
  assert.match(w.school.roomLimits[0].extraDates[0], /-16$/);
  assert.deepEqual(w.school.roomLimits[0].blockedWeekdays, [2]);
  console.log(
    "Mobile signup, verification, sign-in, recovery, and school setup passed",
  );
} catch (e) {
  const body = await p
    .locator("body")
    .innerText({ timeout: 1000 })
    .catch(() => "");
  if (body) console.log(body.slice(0, 320));
  throw e;
} finally {
  await browser.close();
}
