import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { drizzle as postgres } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { claimLocalStore } from "./lock";
const directory = path.resolve(
  process.env.AIRBELL_LOCAL_DB || ".local/airbell",
);
function connect() {
  if (process.env.DATABASE_URL)
    return postgres(new Pool({ connectionString: process.env.DATABASE_URL }), {
      schema,
    });
  if (process.env.VERCEL) throw Error("Set DATABASE_URL");
  mkdirSync(".local", { recursive: true });
  return drizzle(new PGlite(directory), { schema });
}
const g = globalThis as typeof globalThis & {
  airBellStore?: ReturnType<typeof connect>;
};
let locked = false;
export function database() {
  if (!locked && !process.env.DATABASE_URL && !process.env.VERCEL) {
    mkdirSync(path.dirname(directory), { recursive: true });
    claimLocalStore(directory);
    locked = true;
  }
  return (g.airBellStore ??= connect());
}
