import { request } from "playwright";
import assert from "node:assert/strict";
const baseURL = process.env.TEST_URL || "http://localhost:3000";
const ctx = () =>
  request.newContext({ baseURL, extraHTTPHeaders: { Origin: baseURL } });
const post = async (client, data, path = "/api/workspace", ok = true) => {
  const res = await client.post(path, { data });
  const body = await res.text();
  assert.equal(
    res.ok(),
    ok,
    "status " + res.status() + " " + body.slice(0, 100),
  );
  return JSON.parse(body);
};
const admin = await ctx(),
  teacher = await ctx(),
  second = await ctx();
const password = crypto.randomUUID();
const email = () => crypto.randomUUID() + "@example.org";
const address = email();
for (const client of [admin, teacher, second])
  await post(
    client,
    {
      name: "Test coordinator",
      email: client === admin ? address : email(),
      password,
    },
    "/api/auth/sign-up/email",
  );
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
await post(second, { op: "invite", id, version: 0 }, undefined, false);
assert.equal((await post(second, read)).teachers.length, 0);
await post(admin, { op: "revoke", version: 1, id });
assert.equal((await post(teacher, read)).w, undefined);
await post(admin, {}, "/api/auth/sign-out");
await post(admin, read, undefined, false);
await post(admin, { email: address, password }, "/api/auth/sign-in/email");
assert.equal((await post(admin, read)).w.school.name, "School A");
console.log("School membership, sign-in and access checks passed");
