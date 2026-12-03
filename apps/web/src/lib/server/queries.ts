import { and, desc, eq, gte, sql } from "drizzle-orm";
import {
  DAY_MS,
  type DailyPoint,
  type EventKind,
  type ReferrerRow,
  type SiteKind,
  type SiteRow,
  type TopRow,
} from "@kazoeru/shared/contract";
import { events, sites, watchlist } from "@kazoeru/shared/schema";
import { fillDays } from "#lib/series";
import { isValidSiteKey } from "#lib/site-key";
import { db } from "./db/index.ts";

function since(days: number): Date {
  return new Date(Date.now() - days * DAY_MS);
}

/** Human traffic for one site inside the window: the bot filter lives here so every query shares it. */
function windowed(siteKey: string, days: number) {
  return and(eq(events.site, siteKey), eq(events.isBot, false), gte(events.ts, since(days)));
}

type SiteAggregateRow = {
  key: string;
  name: string;
  kind: string;
  public: boolean;
  visitors1: number;
  visitors7: number;
  visitors30: number;
  previous30: number;
  last_seen: unknown;
};

function isoOrNull(value: unknown): string | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  if (typeof value !== "string" && typeof value !== "number") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/**
 * One aggregate for the whole portfolio. The bot filter sits on the join, not in a WHERE
 * clause, so a site with no events still comes back with zeros instead of disappearing.
 */
async function siteAggregates(admin: boolean, siteKey: string | null): Promise<SiteRow[]> {
  const previous30 = admin
    ? sql`(count(distinct e.visitor) filter (where e.ts >= now() - interval '60 days' and e.ts < now() - interval '30 days'))::int`
    : sql`0::int`;
  const visibility = admin ? sql`true` : sql`sites."public" = true`;
  const scope = siteKey ? sql`and sites.key = ${siteKey}` : sql``;

  const { rows } = await db.execute<SiteAggregateRow>(sql`
		select
			sites.key,
			sites.name,
			sites.kind,
			sites."public" as public,
			(count(distinct e.visitor) filter (where e.ts >= now() - interval '1 day'))::int as visitors1,
			(count(distinct e.visitor) filter (where e.ts >= now() - interval '7 days'))::int as visitors7,
			(count(distinct e.visitor) filter (where e.ts >= now() - interval '30 days'))::int as visitors30,
			${previous30} as previous30,
			(select max(b.ts) from events b where b.site = sites.key and b.is_bot = false) as last_seen
		from sites
		left join events e
			on e.site = sites.key
			and e.is_bot = false
			and e.ts >= now() - interval '60 days'
		where ${visibility} ${scope}
		group by sites.key, sites.name, sites.kind, sites."public"
		order by visitors30 desc, name asc
	`);

  return rows.map((row) => ({
    key: row.key,
    name: row.name,
    kind: row.kind as SiteKind,
    public: row.public,
    visitors1: Number(row.visitors1),
    visitors7: Number(row.visitors7),
    visitors30: Number(row.visitors30),
    previous30: Number(row.previous30),
    lastSeen: isoOrNull(row.last_seen),
  }));
}

export async function listSites(admin: boolean): Promise<SiteRow[]> {
  return siteAggregates(admin, null);
}

/** One site's headline numbers. Visibility is the caller's job: the route turns a private row into a 403. */
export async function siteSummary(siteKey: string, admin: boolean): Promise<SiteRow | null> {
  if (!isValidSiteKey(siteKey)) return null;
  const [row] = await siteAggregates(admin, siteKey);
  return row ?? null;
}

/** Whether a site exists and the caller may see it: admins see every site, others only public ones. One primary-key lookup. */
export async function siteVisibleTo(siteKey: string, admin: boolean): Promise<boolean> {
  if (!isValidSiteKey(siteKey)) return false;

  const rows = await db
    .select({ key: sites.key })
    .from(sites)
    .where(and(eq(sites.key, siteKey), admin ? undefined : eq(sites.public, true)))
    .limit(1);
  return rows.length > 0;
}

export async function siteExists(siteKey: string): Promise<boolean> {
  if (!isValidSiteKey(siteKey)) return false;
  const rows = await db
    .select({ key: sites.key })
    .from(sites)
    .where(eq(sites.key, siteKey))
    .limit(1);
  return rows.length > 0;
}

export async function dailySeries(siteKey: string, days: number): Promise<DailyPoint[]> {
  if (!isValidSiteKey(siteKey)) return [];

  // UTC, like fillDays: the session time zone must not shift events into a neighbouring day.
  const day = sql`date_trunc('day', ${events.ts} at time zone 'UTC')`;

  const rows = await db
    .select({
      day: sql<string>`to_char(${day}, 'YYYY-MM-DD')`,
      views: sql<number>`(count(*))::int`,
      visitors: sql<number>`(count(distinct ${events.visitor}))::int`,
    })
    .from(events)
    .where(windowed(siteKey, days))
    .groupBy(day)
    .orderBy(day);

  // A chart lays its points out evenly, so a quiet day has to be a zero, not a hole.
  return fillDays(rows, days);
}

/**
 * Human visitors per site per UTC day, for the portfolio sparklines. One grouped query covers every
 * site. Sites with no human events are absent, so callers read them with `?? []`.
 */
export async function portfolioSparklines(days = 14): Promise<Record<string, number[]>> {
  const day = sql<string>`to_char(date_trunc('day', ${events.ts} at time zone 'UTC'), 'YYYY-MM-DD')`;

  const rows = await db
    .select({
      site: events.site,
      day,
      views: sql<number>`(count(*))::int`,
      visitors: sql<number>`(count(distinct ${events.visitor}))::int`,
    })
    .from(events)
    .where(and(eq(events.isBot, false), gte(events.ts, since(days))))
    .groupBy(events.site, day);

  const bySite = new Map<string, DailyPoint[]>();
  for (const row of rows) {
    const points = bySite.get(row.site) ?? [];
    points.push({ day: row.day, views: row.views, visitors: row.visitors });
    bySite.set(row.site, points);
  }

  const sparks: Record<string, number[]> = {};
  for (const [site, points] of bySite) {
    sparks[site] = fillDays(points, days).map((point) => point.visitors);
  }
  return sparks;
}

export async function topNames(
  siteKey: string,
  days: number,
  kind: EventKind,
  limit = 10,
): Promise<TopRow[]> {
  if (!isValidSiteKey(siteKey)) return [];

  return db
    .select({
      name: events.name,
      views: sql<number>`(count(*))::int`,
      visitors: sql<number>`(count(distinct ${events.visitor}))::int`,
    })
    .from(events)
    .where(and(windowed(siteKey, days), eq(events.kind, kind)))
    .groupBy(events.name)
    .orderBy(desc(sql`count(*)`), events.name)
    .limit(limit);
}

export type EventSummaryRow = {
  name: string;
  views: number;
  visitors: number;
  lastSeen: string | null;
};

/** Custom event names for one site in the window, busiest first. Human traffic only. */
export async function eventSummary(
  siteKey: string,
  days: number,
  limit = 51,
): Promise<EventSummaryRow[]> {
  if (!isValidSiteKey(siteKey)) return [];

  const rows = await db
    .select({
      name: events.name,
      views: sql<number>`(count(*))::int`,
      visitors: sql<number>`(count(distinct ${events.visitor}))::int`,
      lastSeen: sql<unknown>`max(${events.ts})`,
    })
    .from(events)
    .where(and(windowed(siteKey, days), eq(events.kind, "event")))
    .groupBy(events.name)
    .orderBy(desc(sql`count(*)`), events.name)
    .limit(limit);

  return rows.map((row) => ({
    name: row.name,
    views: Number(row.views),
    visitors: Number(row.visitors),
    lastSeen: isoOrNull(row.lastSeen),
  }));
}

export type PropBreakdownRow = { prop: string; value: string; n: number; total: number };

/**
 * Prop key and value counts for one event name, in one statement. Each prop keeps its top 5 values
 * by count, and `total` is that prop's count over all its values, so a prop with many small values
 * cannot push other props out of the result. A JSON null and an empty string both count as "".
 * Every value is a bound parameter. Values are cut to 200 characters. At most 200 rows come back.
 */
export async function propBreakdown(
  siteKey: string,
  name: string,
  days: number,
): Promise<PropBreakdownRow[]> {
  if (!isValidSiteKey(siteKey)) return [];

  const eventName = name.slice(0, 300);
  const { rows } = await db.execute<{ prop: string; value: string; n: number; total: number }>(sql`
		with counts as (
			select
				kv.key as prop,
				coalesce(left(kv.value, 200), '') as value,
				count(*)::int as n
			from events e
			cross join lateral jsonb_each_text(
				case when jsonb_typeof(e.props) = 'object' then e.props else '{}'::jsonb end
			) as kv
			where e.site = ${siteKey}
				and e.name = ${eventName}
				and e.is_bot = false
				and e.ts >= ${since(days).toISOString()}::timestamptz
			group by kv.key, coalesce(left(kv.value, 200), '')
		),
		ranked as (
			select
				prop,
				value,
				n,
				row_number() over (partition by prop order by n desc, value collate "C" asc) as rn,
				(sum(n) over (partition by prop))::int as total
			from counts
		)
		select prop, value, n, total
		from ranked
		where rn <= 5
		order by total desc, prop collate "C" asc, n desc, value collate "C" asc
		limit 200
	`);

  return rows.map((row) => ({
    prop: row.prop,
    value: row.value,
    n: Number(row.n),
    total: Number(row.total),
  }));
}

export async function referrers(siteKey: string, days: number, limit = 10): Promise<ReferrerRow[]> {
  if (!isValidSiteKey(siteKey)) return [];

  const rows = await db
    .select({
      referrer: events.referrer,
      views: sql<number>`(count(*))::int`,
    })
    .from(events)
    .where(
      and(
        windowed(siteKey, days),
        sql`${events.referrer} is not null and ${events.referrer} <> ''`,
      ),
    )
    .groupBy(events.referrer)
    .orderBy(desc(sql`count(*)`), events.referrer)
    .limit(limit);

  return rows.map((row) => ({ referrer: row.referrer ?? "", views: row.views }));
}

export async function breakdown(
  siteKey: string,
  column: "country" | "device",
  days: number,
): Promise<TopRow[]> {
  if (!isValidSiteKey(siteKey)) return [];

  // Column names come from a closed union, so this stays a constant expression, never user input.
  const value = sql<string>`${column === "country" ? events.country : events.device}`;

  return db
    .select({
      name: value,
      views: sql<number>`(count(*))::int`,
      visitors: sql<number>`(count(distinct ${events.visitor}))::int`,
    })
    .from(events)
    .where(and(windowed(siteKey, days), sql`${value} is not null and ${value} <> ''`))
    .groupBy(value)
    .orderBy(desc(sql`count(*)`), value);
}

export async function botCount(siteKey: string, days: number): Promise<number> {
  if (!isValidSiteKey(siteKey)) return 0;

  const rows = await db
    .select({ bots: sql<number>`(count(*))::int` })
    .from(events)
    .where(and(eq(events.site, siteKey), eq(events.isBot, true), gte(events.ts, since(days))));

  return Number(rows[0]?.bots ?? 0);
}

export type RecentEvent = {
  id: number;
  ts: string;
  kind: string;
  name: string;
  referrer: string | null;
  country: string | null;
  device: string | null;
  isBot: boolean;
  props: unknown;
};

export async function recentEvents(siteKey: string, limit = 50): Promise<RecentEvent[]> {
  if (!isValidSiteKey(siteKey)) return [];

  const rows = await db
    .select({
      id: events.id,
      ts: events.ts,
      kind: events.kind,
      name: events.name,
      referrer: events.referrer,
      country: events.country,
      device: events.device,
      isBot: events.isBot,
      props: events.props,
    })
    .from(events)
    .where(eq(events.site, siteKey))
    .orderBy(desc(events.ts), desc(events.id))
    .limit(limit);

  return rows.map((row) => ({ ...row, ts: row.ts.toISOString() }));
}

export async function watchlistFor(userId: string): Promise<string[]> {
  const rows = await db
    .select({ siteKey: watchlist.siteKey })
    .from(watchlist)
    .where(eq(watchlist.userId, userId));
  return rows.map((row) => row.siteKey);
}

export async function isWatching(userId: string, siteKey: string): Promise<boolean> {
  if (!isValidSiteKey(siteKey)) return false;

  const rows = await db
    .select({ siteKey: watchlist.siteKey })
    .from(watchlist)
    .where(and(eq(watchlist.userId, userId), eq(watchlist.siteKey, siteKey)))
    .limit(1);
  return rows.length > 0;
}

export async function toggleWatch(userId: string, siteKey: string): Promise<void> {
  if (!isValidSiteKey(siteKey)) return;

  const match = and(eq(watchlist.userId, userId), eq(watchlist.siteKey, siteKey));
  const existing = await db
    .select({ siteKey: watchlist.siteKey })
    .from(watchlist)
    .where(match)
    .limit(1);

  if (existing.length > 0) {
    await db.delete(watchlist).where(match);
    return;
  }

  await db.insert(watchlist).values({ userId, siteKey }).onConflictDoNothing();
}

export async function addSite(input: {
  key: string;
  name: string;
  kind: SiteKind;
  public: boolean;
}): Promise<void> {
  if (!isValidSiteKey(input.key)) throw new Error("Invalid site key");

  await db.insert(sites).values(input).onConflictDoNothing();
}

export async function setSiteVisibility(key: string, isPublic: boolean): Promise<void> {
  if (!isValidSiteKey(key)) return;

  await db.update(sites).set({ public: isPublic }).where(eq(sites.key, key));
}
