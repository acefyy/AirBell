import { appOrigin, expiry, sendAccountMail } from "./mail";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { database } from "../db";
import * as schema from "../db/schema";
import { readFileSync } from "node:fs";
function create() {
  const secret =
    process.env.BETTER_AUTH_SECRET ||
    (!process.env.DATABASE_URL && readFileSync(".local/secret", "utf8"));
  if (!secret) throw Error("Set BETTER_AUTH_SECRET");
  return betterAuth({
    secret,
    baseURL: appOrigin(),
    database: drizzleAdapter(database(), { provider: "pg", schema }),
    appName: "AirBell",
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: expiry.reset,
      sendResetPassword: ({ user, url }) =>
        sendAccountMail("reset", user.email, url),
    },
    emailVerification: {
      sendOnSignUp: true,
      expiresIn: expiry.verify,
      sendVerificationEmail: ({ user, url }) =>
        sendAccountMail("verify", user.email, url),
    },
  });
}
let instance: ReturnType<typeof create>;
export const auth = () => (instance ??= create());
