"use client";
import { useState } from "react";
import { Brand, Button, Field } from "./ui";
export function Account({ signup }: { signup: boolean }) {
  const [error, set] = useState(""),
    [busy, wait] = useState(false);
  return (
    <div className="center">
      <Brand />
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          wait(true);
          try {
            const r = await fetch(
              "/api/auth/" + (signup ? "sign-up" : "sign-in") + "/email",
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(
                  Object.fromEntries(new FormData(e.currentTarget)),
                ),
              },
            );
            if (!r.ok)
              throw Error((await r.json()).message || "Check your details");
            location.replace("/planner");
          } catch (e) {
            set(String(e));
            wait(false);
          }
        }}
      >
        <h2>{signup ? "Create your account" : "Welcome back"}</h2>
        {signup && <Field label="Your name" name="name" required />}
        <Field type="email" label="Email" name="email" required />
        <Field
          type="password"
          label="Password"
          name="password"
          required
          minLength={8}
          autoComplete={signup ? "new-password" : "current-password"}
        />
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
        <Button disabled={busy} type="submit" variant="primary">
          {signup ? "Create account" : "Sign in"}
        </Button>
        <a className="link" href={signup ? "/planner" : "/planner?signup"}>
          {signup ? "Already registered? Sign in" : "Create an account"}
        </a>
      </form>
      <a href="/planner?demo">Try the demo</a>
    </div>
  );
}
