import * as v from 'valibot';
import { and, eq, gte, sql } from 'drizzle-orm';
import { db, deviceOf, isBot, isIgnored, shortHash, type Env } from './db';
import { events } from './schema';
import { TRACKER_SCRIPT } from './tracker';

const CORS = {
	'access-control-allow-origin': '*',
	'access-control-allow-headers': 'content-type,authorization',
	'access-control-allow-methods': 'POST,GET,OPTIONS',
};

const CollectPayload = v.object({
	/** site key */
	k: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
	/** pageview | event */
	t: v.optional(v.picklist(['pageview', 'event']), 'pageview'),
	/** path for a pageview, event name for an event */
	n: v.pipe(v.string(), v.minLength(1), v.maxLength(300)),
	r: v.optional(v.string(), ''),
	p: v.optional(v.record(v.string(), v.unknown())),
});

const DAY_MS = 86_400_000;
const SESSION_MS = 1_800_000;

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);

		if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });
		if (url.pathname === '/collect') return collect(request, env);
		if (url.pathname === '/kazo.js') return tracker();
		if (url.pathname === '/health') return json({ ok: true });
		if (url.pathname.startsWith('/api/')) return query(request, url, env);
		return json({ error: 'not_found' }, 404);
	},

	/**
	 * Nothing here is required for correctness of the collect path, and Phase 1
	 * has no rollup job. Kept as a seat for the nightly rollup in Phase 3.
	 */
	async scheduled(): Promise<void> {
		return;
	},
} satisfies ExportedHandler<Env>;

async function collect(request: Request, env: Env): Promise<Response> {
	if (request.method !== 'POST') return new Response(null, { status: 405, headers: CORS });

	const parsed = v.safeParse(CollectPayload, await request.json().catch(() => null));
	if (!parsed.success) return new Response(null, { status: 400, headers: CORS });
	const body = parsed.output;

	const ip = request.headers.get('cf-connecting-ip') ?? '';
	// Dropped before any hashing or insert, so private visits leave no trace.
	if (isIgnored(ip, env.IGNORE_CIDRS)) return new Response(null, { status: 204, headers: CORS });

	const userAgent = request.headers.get('user-agent') ?? '';
	const day = new Date().toISOString().slice(0, 10);
	const visitor = await shortHash(`${day}|${env.SALT}|${ip}|${userAgent}`);
	const session = await shortHash(`${Math.floor(Date.now() / SESSION_MS)}|${visitor}`);

	await db(env).insert(events).values({
		site: body.k,
		kind: body.t,
		name: body.n,
		referrer: body.r ? body.r.slice(0, 500) : null,
		country: request.headers.get('cf-ipcountry') ?? null,
		device: deviceOf(userAgent),
		isBot: isBot(userAgent, request.headers.get('cf-verified-bot')),
		visitor,
		session,
		props: body.p ?? null,
	});

	return new Response(null, { status: 204, headers: CORS });
}

function tracker(): Response {
	return new Response(TRACKER_SCRIPT, {
		headers: {
			'content-type': 'application/javascript; charset=utf-8',
			'cache-control': 'public, max-age=600',
			...CORS,
		},
	});
}

async function query(request: Request, url: URL, env: Env): Promise<Response> {
	const auth = request.headers.get('authorization') ?? '';
	if (env.QUERY_TOKEN && auth !== `Bearer ${env.QUERY_TOKEN}`) {
		return json({ error: 'unauthorized' }, 401);
	}

	const site = url.searchParams.get('site');
	if (!site) return json({ error: 'site is required' }, 400);
	const days = Math.min(Math.max(Number(url.searchParams.get('days') ?? 7), 1), 365);
	const since = new Date(Date.now() - days * DAY_MS);
	const scope = and(eq(events.site, site), eq(events.isBot, false), gte(events.ts, since));

	const d = db(env);

	if (url.pathname === '/api/summary') {
		const rows = await d
			.select({
				day: sql<string>`to_char(date_trunc('day', ${events.ts}), 'YYYY-MM-DD')`,
				views: sql<number>`count(*)::int`,
				visitors: sql<number>`count(distinct ${events.visitor})::int`,
			})
			.from(events)
			.where(scope)
			.groupBy(sql`1`)
			.orderBy(sql`1`);
		return json({ site, days, rows });
	}

	if (url.pathname === '/api/top') {
		const limit = Math.min(Math.max(Number(url.searchParams.get('limit') ?? 10), 1), 100);
		const rows = await d
			.select({
				name: events.name,
				views: sql<number>`count(*)::int`,
				visitors: sql<number>`count(distinct ${events.visitor})::int`,
			})
			.from(events)
			.where(scope)
			.groupBy(events.name)
			.orderBy(sql`2 desc`)
			.limit(limit);
		return json({ site, days, rows });
	}

	return json({ error: 'not_found' }, 404);
}

function json(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { 'content-type': 'application/json', ...CORS },
	});
}
