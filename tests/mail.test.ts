import { test } from "node:test";
import assert from "node:assert/strict";
import { mailMode, sendAccountMail } from "../lib/mail";

test("Resend receives branded text and HTML with fixed app callbacks", async (t) => {
  process.env.BETTER_AUTH_URL = "https://school.example.org";
  process.env.RESEND_FROM = "AirBell <hello@school.example.org>";
  delete process.env.RESEND_API_KEY;
  assert.equal(mailMode(), "unconfigured");
  process.env.RESEND_API_KEY = "test-only";
  delete process.env.RESEND_BASE_URL;
  assert.equal(mailMode(), "resend");
  const payloads: Record<string, string>[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, opts: RequestInit) => {
    assert.equal(url, "https://api.resend.com/emails");
    payloads.push(JSON.parse(String(opts.body)));
    return Response.json({ id: "test" });
  });
  for (const purpose of ["verify", "reset"] as const) {
    await sendAccountMail(
      purpose,
      "staff@example.org",
      "https://school.example.org/api/auth/" +
        purpose +
        "?token=example&callbackURL=other",
    );
    const body = payloads.at(-1)!;
    assert.equal(body.from, process.env.RESEND_FROM);
    assert.deepEqual([body.to].flat(), ["staff@example.org"]);
    assert.ok(body.html.includes("&amp;callbackURL="));
    assert.match(body.subject, /AirBell/);
    const link = new URL(body.text.split("\n\n")[3]);
    assert.equal(
      link.searchParams.get("callbackURL"),
      process.env.BETTER_AUTH_URL +
        "/planner?" +
        (purpose === "verify" ? "verified" : "reset"),
    );
    assert.ok(!body.text.includes("test-only"));
  }
  assert.equal(payloads.length, 2);
});
