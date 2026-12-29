import {
  pgTable,
  text,
  integer,
  timestamp,
  boolean,
  jsonb,
} from "drizzle-orm/pg-core";
import type { Workspace, Notice } from "../lib/model";
const id = () => text().primaryKey();
const stamps = () => ({
  createdAt: timestamp().defaultNow().notNull(),
  updatedAt: timestamp().defaultNow().notNull(),
});
export const user = pgTable("user", {
  id: id(),
  name: text().notNull(),
  email: text().unique().notNull(),
  emailVerified: boolean().notNull(),
  image: text(),
  ...stamps(),
});
const uid = () =>
  text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });
export const session = pgTable("session", {
  id: id(),
  userId: uid(),
  token: text().unique().notNull(),
  expiresAt: timestamp().notNull(),
  ipAddress: text(),
  userAgent: text(),
  ...stamps(),
});
export const account = pgTable("account", {
  id: id(),
  userId: uid(),
  accountId: text().notNull(),
  providerId: text().notNull(),
  password: text(),
  accessToken: text(),
  refreshToken: text(),
  idToken: text(),
  accessTokenExpiresAt: timestamp(),
  refreshTokenExpiresAt: timestamp(),
  scope: text(),
  ...stamps(),
});
export const verification = pgTable("verification", {
  id: id(),
  identifier: text().notNull(),
  value: text().notNull(),
  expiresAt: timestamp().notNull(),
  ...stamps(),
});
export const schools = pgTable("schools", {
  id: id(),
  version: integer().default(0).notNull(),
  data: jsonb().$type<Workspace>().notNull(),
});
export const members = pgTable("members", {
  userId: uid().primaryKey(),
  school: text()
    .notNull()
    .references(() => schools.id),
  role: text().notNull(),
  morningDigest: boolean().default(false).notNull(),
  lastDigest: text(),
});
export const publications = pgTable("publications", {
  id: id(),
  school: text()
    .notNull()
    .references(() => schools.id),
  content: jsonb().$type<Notice>().notNull(),
});
