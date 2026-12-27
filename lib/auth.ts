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
    baseURL:
      process.env.BETTER_AUTH_URL ||
      "http://localhost:" + (process.env.PORT || "3000"),
    database: drizzleAdapter(database(), { provider: "pg", schema }),
    emailAndPassword: { enabled: true },
  });
}
let instance: ReturnType<typeof create>;
export const auth = () => (instance ??= create());
