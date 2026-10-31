import {
  bigserial,
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * One row per property: a site, a desktop app, a remote MCP server.
 * `key` is the short slug the tracker sends (`souk`, `lingo`, `mcp-tomoshi`).
 */
export const sites = pgTable("sites", {
  key: text("key").primaryKey(),
  name: text("name").notNull(),
  kind: text("kind").notNull().default("site"), // site | app | mcp | cli | other
  public: boolean("public").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Append only. `visitor` and `session` are day-salted hashes; an IP is never stored.
 */
export const events = pgTable(
  "events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    site: text("site").notNull(),
    ts: timestamp("ts", { withTimezone: true }).notNull().defaultNow(),
    kind: text("kind").notNull(), // pageview | event
    name: text("name").notNull(), // '/pricing' | 'tool:qr-code'
    referrer: text("referrer"),
    country: text("country"),
    device: text("device"),
    isBot: boolean("is_bot").notNull().default(false),
    visitor: text("visitor").notNull(),
    session: text("session"),
    props: jsonb("props"),
  },
  (table) => [
    index("events_site_ts").on(table.site, table.ts.desc()),
    index("events_site_name_ts").on(table.site, table.name, table.ts.desc()),
  ],
);

/**
 * Nightly rollup so the dashboard stays fast once raw events get big.
 * Phase 1 does not need it; the table exists so the shape never changes later.
 */
export const dailyRollup = pgTable(
  "daily_rollup",
  {
    site: text("site").notNull(),
    day: date("day").notNull(),
    name: text("name").notNull(),
    views: integer("views").notNull().default(0),
    visitors: integer("visitors").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.site, table.day, table.name] })],
);

/**
 * `userId` holds a Better Auth `user.id`. Kept as plain text with no foreign key
 * because the auth tables are generated separately by `auth:schema`.
 */
export const watchlist = pgTable(
  "watchlist",
  {
    userId: text("user_id").notNull(),
    siteKey: text("site_key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.siteKey] })],
);

export * from "./auth.schema";
