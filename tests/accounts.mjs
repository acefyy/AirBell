import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { request } from "playwright";
import assert from "node:assert/strict";
const baseURL = process.env.TEST_URL || "http://localhost:3000";
const ctx = () =>
  request.newContext({ baseURL, extraHTTPHeaders: { Origin: baseURL } });
const post = async (client, data, path = "/api/workspace", ok = true) => {
  let res = await client.post(path, { data });
  // The three test accounts share one local IP. Respect the server cooldown.
  if (res.status() === 429) {
    const seconds = Number(
      res.headers()["x-retry-after"] || res.headers()["retry-after"] || 10,
    );
    await new Promise((resolve) => setTimeout(resolve, (seconds + 1) * 1000));
    res = await client.post(path, { data });
  }
  const body = await res.text();
  assert.equal(
    res.ok(),
    ok,
    "status " + res.status() + " " + body.slice(0, 100),
  );
  return JSON.parse(body);
};
async function mail(purpose, email) {
  const id = createHash("sha256").update(email).digest("hex");
  const filename = ".local/mail/" + purpose + "-" + id + ".json";
  const message = JSON.parse(await readFile(filename, "utf8"));
  assert.equal(message.to, email);
  assert.equal(new URL(message.url).origin, baseURL);
  assert.ok(
    message.html.includes("AirBell") && message.text.includes(message.url),
  );
  return message.url;
}
const admin = await ctx(),
  teacher = await ctx(),
  second = await ctx();
const password = crypto.randomUUID();
const email = () => crypto.randomUUID() + "@example.org";
const address = email();
const mode = await admin.get("/api/auth/get-session");
assert.equal(
  mode.headers()["x-airbell-mail"],
  "preview",
  "Only run against the local email preview",
);
for (const client of [admin, teacher, second]) {
  const userEmail = client === admin ? address : email();
  const credentials = { email: userEmail, password };
  const registered = await post(
    client,
    { name: "Test coordinator", ...credentials },
    "/api/auth/sign-up/email",
  );
  assert.equal(registered.token, null);
  await post(client, { op: "read" }, undefined, false);
  const blocked = await post(
    client,
    credentials,
    "/api/auth/sign-in/email",
    false,
  );
  assert.equal(blocked.code, "EMAIL_NOT_VERIFIED");
  await mail("verify", userEmail);
  if (client === admin)
    await post(
      client,
      { email: userEmail },
      "/api/auth/send-verification-email",
    );
  const link = await mail("verify", userEmail);
  const result = await client.get(link, { maxRedirects: 0 });
  assert.ok(result.headers().location?.endsWith("/planner?verified"));
  await post(client, credentials, "/api/auth/sign-in/email");
}
const school = {
  name: "School A",
  city: "Okara",
  lat: 30.81,
  lon: 73.45,
  zone: "Asia/Karachi",
  days: [1, 2, 3, 4, 5],
  open: "07:00",
  close: "15:00",
  rooms: "Hall",
  limit: 101,
  restriction: "",
};
const a = await post(admin, { op: "profile", school });
console.log("Forecast hours", a.f.hours.length);
const b = await post(second, {
  op: "profile",
  school: { ...school, name: "School B" },
});
assert.equal(b.w.school.name, "School B");
const read = { op: "read" };
const id = (await post(teacher, read)).account;
await post(admin, { op: "invite", version: 0, id });
const t = await post(teacher, read);
assert.equal(t.role, "teacher");
assert.equal(t.w.school.name, "School A");
await post(
  teacher,
  { op: "profile", school, version: t.version },
  undefined,
  false,
);
await post(
  teacher,
  { op: "publish", id: crypto.randomUUID(), version: t.version },
  undefined,
  false,
);
const conflict = await post(second, { op: "invite", id, version: 0 }, undefined, false);
assert.match(conflict.error, /already belongs to a school/);
assert.ok(!conflict.error.includes("School A"));
const unchanged = await post(second, read);
assert.equal(unchanged.teachers.length, 0);
assert.equal(unchanged.version, 0);
assert.equal((await post(teacher, read)).w.school.name, "School A");
await post(admin, { op: "revoke", version: 1, id });
assert.equal((await post(teacher, read)).w, undefined);
await post(admin, {}, "/api/auth/sign-out");
await post(admin, read, undefined, false);
await post(admin, { email: address, password }, "/api/auth/sign-in/email");
assert.equal((await post(admin, read)).w.school.name, "School A");
const reset = await ctx();
const known = await post(
  reset,
  { email: address },
  "/api/auth/request-password-reset",
);
const unknown = await post(
  reset,
  { email: email() },
  "/api/auth/request-password-reset",
);
assert.deepEqual(known, unknown);
const resetURL = await mail("reset", address);
const result = await reset.get(resetURL, { maxRedirects: 0 });
const dest = new URL(result.headers().location, baseURL);
assert.equal(dest.pathname, "/planner");
assert.ok(dest.searchParams.has("reset"));
const token = dest.searchParams.get("token");
assert.ok(token);
const newPassword = crypto.randomUUID();
await post(reset, { token, newPassword }, "/api/auth/reset-password");
await post(admin, read, undefined, false);
await post(reset, { token, newPassword }, "/api/auth/reset-password", false);
await post(
  reset,
  { email: address, password },
  "/api/auth/sign-in/email",
  false,
);
await post(
  reset,
  { email: address, password: newPassword },
  "/api/auth/sign-in/email",
);
assert.equal((await post(reset, read)).w.school.name, "School A");
console.log(
  "Verification, recovery, sign-in, session revocation and school permissions passed",
);
