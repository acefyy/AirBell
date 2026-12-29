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
});
p.setDefaultTimeout(10000);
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
  console.log(
    "Mobile signup, verification, resend, sign-in and recovery passed",
  );
} catch (e) {
  console.log((await p.locator("body").innerText()).slice(0, 320));
  throw e;
} finally {
  await browser.close();
}
