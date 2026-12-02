import { bigint, boolean, char, index, int, longtext, mediumtext, mysqlTable, varchar } from "drizzle-orm/mysql-core";

export const entries = mysqlTable("entries", {
  id: varchar({ length: 100 }).primaryKey(),
  title: varchar({ length: 120 }).notNull(),
  kind: varchar({ length: 16, enum: ["studio", "personal", "group", "blog"] }).notNull(),
  category: varchar({ length: 80 }).notNull(),
  summary: varchar({ length: 320 }).notNull(),
  body: mediumtext().notNull(),
  link: varchar({ length: 1000 }).notNull(),
  cover: varchar({ length: 255 }).notNull(),
  year: varchar({ length: 4 }).notNull(),
  credits: varchar({ length: 180 }).notNull(),
  status: varchar({ length: 16, enum: ["draft", "published", "removed"] }).notNull(),
  updatedAt: varchar("updated_at", { length: 32 }).notNull(),
  publishedAt: varchar("published_at", { length: 32 }).notNull(),
}, table => [
  index("entries_cover_idx").on(table.cover, table.status),
  index("entries_status_kind_idx").on(table.status, table.kind),
]);

export const studioSettings = mysqlTable("studio_settings", {
  id: varchar({ length: 32 }).primaryKey(),
  partnerName: varchar("partner_name", { length: 100 }).notNull(),
  partnerUrl: varchar("partner_url", { length: 1000 }).notNull(),
});

export const siteContent = mysqlTable("site_content", {
  section: varchar({ length: 32 }).primaryKey(),
  value: longtext().notNull(),
  revision: char({ length: 36 }).notNull(),
});

export const adminAccounts = mysqlTable("admin_accounts", {
  username: varchar({ length: 32 }).primaryKey(),
  salt: char({ length: 32 }).notNull(),
  digest: char({ length: 64 }).notNull(),
  version: char({ length: 32 }).notNull(),
  mustChange: boolean("must_change").notNull(),
  failures: int().notNull(),
  blockedUntil: bigint("blocked_until", { mode: "number" }).notNull(),
});

export const adminSessions = mysqlTable("admin_sessions", {
  tokenHash: char("token_hash", { length: 64 }).primaryKey(),
  accountVersion: char("account_version", { length: 32 }).notNull(),
  expiresAt: bigint("expires_at", { mode: "number" }).notNull(),
}, table => [
  index("admin_sessions_expiry_idx").on(table.expiresAt),
  index("admin_sessions_version_idx").on(table.accountVersion),
]);
