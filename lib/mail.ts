import { Resend } from "resend";
import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

export function appOrigin() {
  const configured = process.env.BETTER_AUTH_URL;
  if (!configured && (process.env.DATABASE_URL || process.env.VERCEL))
    throw Error("Set BETTER_AUTH_URL");
  return new URL(
    configured || "http://localhost:" + (process.env.PORT || "3000"),
  ).origin;
}

export function mailMode() {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  if (key && from) return "resend";
  const host = new URL(appOrigin()).hostname;
  if (
    !key &&
    !from &&
    !process.env.DATABASE_URL &&
    !process.env.VERCEL &&
    ["localhost", "127.0.0.1", "[::1]"].includes(host)
  )
    return "preview";
  return "unconfigured";
}

type Purpose = "verify" | "reset";
export const expiry = { verify: 3600, reset: 1800 };

export function accountMessage(purpose: Purpose, url: string) {
  const verify = purpose === "verify";
  const subject = verify
    ? "Verify your AirBell email"
    : "Reset your AirBell password";
  const action = verify ? "Verify email" : "Choose a new password";
  const intro = verify
    ? "Confirm this email address to sign in and set up your school workspace."
    : "Use this link to choose a new password. Changing it will sign you out on all devices.";
  const note =
    "This link expires in " +
    expiry[purpose] / 60 +
    " minutes. If you didn't request this email, you can ignore it.";
  const safeURL = url
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  return {
    subject,
    text: [subject, intro, action, url, note].join("\n\n"),
    html: `<!doctype html><html lang="en"><body style="margin:0;padding:32px 14px;background:#eff6ff;color:#102c46;font:16px/1.55 Arial,sans-serif">
    <div style="max-width:480px;margin:auto;background:white;border-radius:22px;padding:32px">
    <strong style="font-size:21px;color:#1259cf">AirBell</strong>
    <h1 style="font-size:26px;line-height:1.2">${subject}</h1>
    <p>${intro}</p>
    <p style="margin:26px 0"><a href="${safeURL}" style="display:inline-block;background:#1d4ed8;color:white;font-weight:bold;border-radius:24px;padding:12px 24px;text-decoration:none">${action}</a></p>
    <p style="font-size:14px;color:#475569">${note}</p>
    <p style="font-size:12px;color:#475569">If the button doesn't work, copy this link into your browser.</p>
    <a href="${safeURL}" style="font-size:12px;word-break:break-all;color:#1259cf">${safeURL}</a>
    </div></body></html>`,
  };
}

export async function sendAccountMail(
  purpose: Purpose,
  to: string,
  rawURL: string,
) {
  const link = new URL(rawURL);
  // Keep return destinations under application control, even for direct API calls.
  link.searchParams.set(
    "callbackURL",
    appOrigin() +
      (purpose === "verify" ? "/planner?verified" : "/planner?reset"),
  );
  const url = link.toString();
  const mode = mailMode();
  const message = accountMessage(purpose, url);
  if (mode === "preview") {
    await mkdir(".local/mail", { recursive: true, mode: 0o700 });
    const id = createHash("sha256").update(to.toLowerCase()).digest("hex");
    await writeFile(
      ".local/mail/" + purpose + "-" + id + ".json",
      JSON.stringify({ purpose, to, url, ...message }, null, 2),
      { mode: 0o600 },
    );
    return;
  }
  if (mode !== "resend") throw Error("Configure Resend for account email");
  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
    from: process.env.RESEND_FROM!,
    to,
    ...message,
  });
  if (error) throw Error("Resend delivery failed: " + error.name);
}

export async function sendDigest(
  to: string,
  date: string,
  body: string,
  key: string,
) {
  const message = {
    to,
    subject: "AirBell morning brief · " + date,
    text:
      body +
      "\n\n" +
      appOrigin() +
      "/planner\nManage these emails in Daily brief.",
  };
  const mode = mailMode();
  const id = createHash("sha256").update(key).digest("hex");
  if (mode === "preview") {
    await mkdir(".local/mail", { recursive: true, mode: 0o700 });
    await writeFile(
      ".local/mail/digest-" + id + ".json",
      JSON.stringify(message),
      { mode: 0o600 },
    );
    return;
  }
  if (mode !== "resend") throw Error("Configure Resend for morning briefs");
  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send(
    { from: process.env.RESEND_FROM!, ...message },
    { idempotencyKey: id },
  );
  if (error) throw Error("Morning brief delivery failed");
}
