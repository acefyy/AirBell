import env from "@next/env";
import { migrate } from "drizzle-orm/pglite/migrator";
import { migrate as pgMigrate } from "drizzle-orm/node-postgres/migrator";
import { PGlite } from "@electric-sql/pglite";
import { database } from "./index";
import { seed } from "../lib/model";
import { schools } from "./schema";
import { randomBytes } from "node:crypto";
import { mkdirSync, existsSync, writeFileSync } from "node:fs";
async function run() {
  env.loadEnvConfig(process.cwd());
  if (!process.env.DATABASE_URL) {
    mkdirSync(".local", { recursive: true });
    if (!existsSync(".local/secret"))
      writeFileSync(".local/secret", randomBytes(48).toString("hex"));
  }
  const db = database();
  const opts = { migrationsFolder: "db/migrations" };
  if (db.$client instanceof PGlite)
    await migrate(db as Parameters<typeof migrate>[0], opts);
  else await pgMigrate(db as Parameters<typeof pgMigrate>[0], opts);
  if (process.argv.includes("--seed"))
    await db
      .insert(schools)
      .values({ id: "example", data: seed() })
      .onConflictDoNothing();
  if (db.$client instanceof PGlite) await db.$client.close();
  else await db.$client.end();
}
run().catch((e) => {
  console.error(e);
  process.exit(1);
});
