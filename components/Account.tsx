"use client";
import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  RiArrowRightLine,
  RiEyeLine,
  RiEyeOffLine,
  RiMailCheckLine,
  RiMailLine,
  RiUserLine,
  RiLockLine,
} from "@remixicon/react";
import { FlightLink, useDeparture, usePageReady } from "./PageFlight";
import { Button, Field, Brand } from "./ui";
import { buttonStyles } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";
import { IconButton } from "@/components/base/buttons/icon-button";
import { Spinner } from "@/components/base/spinner/spinner";
import { Glide } from "./Paper";

const accountAction = cx(
  buttonStyles.base,
  buttonStyles.variant.secondary,
  buttonStyles.size.medium,
);
const screens = {
  signup: [
    "Create your account",
    "Use your school email to get started.",
    "Create account",
  ],
  signin: ["Welcome back", "Sign in to your school workspace.", "Sign in"],
  forgot: [
    "Forgot your password?",
    "Enter your email to request a password reset.",
    "Send reset link",
  ],
  reset: [
    "Choose a new password",
    "Use at least 8 characters. This signs you out on all devices.",
    "Save new password",
  ],
  verify: [
    "Verify your email",
    "Enter your email to request a new verification link.",
    "Send verification link",
  ],
} as const;
export type AccountMode = keyof typeof screens;

function Password({ create, reset }: { create: boolean; reset: boolean }) {
  const [visible, toggle] = useState(false);
  return (
    <Field
      label={reset ? "New password" : "Password"}
      name="password"
      type={visible ? "text" : "password"}
      required
      minLength={8}
      maxLength={128}
      autoComplete={create ? "new-password" : "current-password"}
      leadingIcon={RiLockLine}
      trailingAddon={
        <IconButton
          size="small"
          variant="ghost"
          aria-label={visible ? "Hide password" : "Show password"}
          icon={visible ? RiEyeOffLine : RiEyeLine}
          onClick={() => toggle(!visible)}
        />
      }
    />
  );
}

export function Account({
  mode,
  authenticated,
}: {
  mode: AccountMode;
  authenticated?: () => void;
}) {
  usePageReady(true);
  const depart = useDeparture();
  const router = useRouter();
  const query = useSearchParams();
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const [preview, setPreview] = useState(false);
  const [inbox, setInbox] = useState<"verify" | "reset">();
  const [email, address] = useState("");
  const [sent, setSent] = useState(false);
  const [title, description, submit] = screens[mode];
  const reset = mode === "reset";
  const invalid = reset && (!query.get("token") || query.has("error"));
  const notice =
    mode === "signin" &&
    (query.has("verified")
      ? "Email verified. Sign in to continue."
      : query.has("updated")
        ? "Password updated. Sign in with your new password."
        : "");

  async function send(path: string, body: Record<string, string>) {
    const response = await fetch("/api/auth/" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setPreview(response.headers.get("X-AirBell-Mail") === "preview");
    if (response.ok) return true;
    const result = await response.json().catch(() => ({}));
    if (result.code === "EMAIL_NOT_VERIFIED") {
      setInbox("verify");
      fail(
        "Verify your email before signing in. You can request another link below.",
      );
    } else if (response.status === 429)
      fail("Too many attempts. Please wait a minute and try again.");
    else if (result.code === "INVALID_TOKEN")
      fail("This link has expired or was already used. Request a new one.");
    else if (response.status >= 500)
      fail(
        "We couldn't complete this request. Please try again or contact your administrator.",
      );
    else if (mode === "signin")
      fail("Check your email and password and try again.");
    else fail(result.message || "Check your details and try again.");
    return false;
  }
  async function handle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const password = String(fields.get("password") || "");
    const userEmail = email.trim();
    wait(true);
    fail("");
    try {
      if (inbox || mode === "verify" || mode === "forgot") {
        const recovery = inbox === "reset" || mode === "forgot";
        if (
          await send(
            recovery ? "request-password-reset" : "send-verification-email",
            { email: userEmail },
          )
        ) {
          setSent(!!inbox);
          setInbox(recovery ? "reset" : "verify");
        }
      } else if (reset) {
        if (password !== fields.get("confirm")) {
          fail("The passwords do not match.");
          return;
        }
        if (
          await send("reset-password", {
            token: query.get("token") || "",
            newPassword: password,
          })
        ) {
          depart(() => router.replace("/planner?updated"));
        }
      } else if (mode === "signup") {
        const name = String(fields.get("name")).trim();
        if (!name) {
          fail("Enter your name.");
          return;
        }
        if (await send("sign-up/email", { email: userEmail, password, name }))
          setInbox("verify");
      } else if (await send("sign-in/email", { email: userEmail, password })) {
        if (authenticated) depart(authenticated);
      }
    } catch {
      fail("We couldn't connect. Check your connection and try again.");
    } finally {
      wait(false);
    }
  }
  return (
    <main className="accountPage">
      <section className="accountSheet">
        <Brand />
        <form onSubmit={handle}>
          {inbox ? (
            <div className="flex flex-col gap-3">
              <RiMailCheckLine
                className="size-10 text-accent-600"
                aria-hidden
              />
              <h1>Check your inbox</h1>
              <p>
                {inbox === "reset"
                  ? "If an account exists for this email, a reset link will arrive shortly. It expires in 30 minutes."
                  : "If this address needs verification, look for a link from AirBell. It expires in one hour."}
              </p>
              <bdi className="text-body-medium text-text-primary">{email}</bdi>
              {preview && (
                <p className="text-body-2-regular">
                  Local preview. Check the project’s .local/mail folder for the
                  link.
                </p>
              )}
              {sent && (
                <p role="status">
                  Request received. Check your spam folder too.
                </p>
              )}
            </div>
          ) : invalid ? (
            <>
              <h1>This link has expired</h1>
              <p>Request a new link to reset your password.</p>
            </>
          ) : (
            <>
              <div>
                <h1>{title}</h1>
                <p>
                  {notice ||
                    (query.has("error")
                      ? "This link is no longer valid. Request a fresh link below."
                      : description)}
                </p>
              </div>
              {mode === "signup" && (
                <Field
                  name="name"
                  label="Your name"
                  required
                  maxLength={100}
                  autoComplete="name"
                  leadingIcon={RiUserLine}
                />
              )}
              {!reset && (
                <Field
                  type="email"
                  label="Email"
                  name="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => address(e.target.value)}
                  leadingIcon={RiMailLine}
                />
              )}
              {(mode === "signin" || mode === "signup" || reset) && (
                <Password reset={reset} create={reset || mode === "signup"} />
              )}
              {mode === "signup" && <small>Use at least 8 characters.</small>}
              {reset && (
                <Field
                  type="password"
                  name="confirm"
                  label="Confirm new password"
                  minLength={8}
                  maxLength={128}
                  required
                  autoComplete="new-password"
                  leadingIcon={RiLockLine}
                />
              )}
              {mode === "signin" && (
                <FlightLink href="/planner?forgot" className="link self-end">
                  Forgot password?
                </FlightLink>
              )}
            </>
          )}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          {!invalid && (
            <Button
              variant="primary"
              disabled={busy}
              type="submit"
              trailingIcon={busy ? undefined : RiArrowRightLine}
            >
              {busy ? <Spinner size="sm" /> : inbox ? "Resend link" : submit}
            </Button>
          )}
          {reset && (
            <FlightLink href="/planner?forgot" className={accountAction}>
              Request another reset link
            </FlightLink>
          )}
          {inbox && (
            <Button
              variant="ghost"
              onClick={() => {
                setInbox(undefined);
                setSent(false);
                fail("");
              }}
            >
              Use a different email
            </Button>
          )}
          {mode === "signin" && !inbox ? (
            <FlightLink href="/planner?signup" className={accountAction}>
              Create an account
            </FlightLink>
          ) : (
            <FlightLink
              href={query.has("signin") ? "/planner" : "/planner?signin"}
              className={accountAction}
            >
              Back to sign in
            </FlightLink>
          )}
        </form>
        <FlightLink href="/planner?demo" className="text-text-secondary">
          Try the demo
        </FlightLink>
      </section>
      <aside className="accountSky" aria-hidden="true">
        <Glide />
        <p>
          A better day <em>outside.</em>
        </p>
      </aside>
    </main>
  );
}
