# Kazoeru

Kazoeru (かぞえる, "to count") is one event endpoint for everything I build: sites, apps, remote MCP servers and local tools. This repository is **Phase 1** of the plan in `AI-Plans/plans/self-hosted-analytics/`: a Cloudflare Worker that accepts events and writes them to Neon Postgres. Nothing is deployed yet.

A read-only copy of that plan sits in `docs/plan/` for local reference. It is gitignored on purpose: `AI-Plans/plans/self-hosted-analytics` is the source of truth, and two tracked copies would drift.

This is a single package, not a monorepo, and not a SvelteKit app. It is one Cloudflare Worker (`src/index.ts`) plus a Drizzle schema, run with Bun. The dashboard in Phase 2 is where SvelteKit comes in, and it will get its own workspace then.

## Why not just InsightFlare

InsightFlare is already counting `svelte-apps.me` and it is fine for web pages. Kazoeru exists for the rest: tool calls from remote MCP servers, usage of local npm tools, and event names I choose. One endpoint, one database, one dashboard, $0.

## What works in this scaffold

| Piece | State |
| --- | --- |
| `POST /collect` ingest, Valibot validated | written, untested against a live database |
| IP ignore list applied before hashing or insert | written |
| Day-rotating visitor hash, no IP stored | written |
| `GET /kazo.js?k=<site>` tracker, 1 pageview plus `window.kazo.track()` | written |
| `GET /api/summary`, `GET /api/top` behind a bearer token | written |
| Neon schema plus Drizzle migrations | schema written, migration not generated |
| Dashboard | not started (Phase 2) |
| Deploy | not done, needs a Neon project first |

## Running it

```bash
bun install
cp .env.example .env      # fill DATABASE_URL, SALT, QUERY_TOKEN
set -a; . ./.env; set +a  # drizzle-kit reads DATABASE_URL from the shell

bun run db:generate       # write the SQL migration from src/schema.ts
bun run db:migrate        # apply it to Neon
bun run check             # tsc --noEmit

# push the secrets, then deploy
bunx wrangler secret put DATABASE_URL
bunx wrangler secret put SALT
bunx wrangler secret put QUERY_TOKEN
bun run deploy
```

Local worker: `bun run dev`. It needs the same three secrets in `.dev.vars`.

## The event shape

```json
{ "k": "souk", "t": "pageview", "n": "/pricing", "r": "https://news.ycombinator.com/" }
{ "k": "mcp-tomoshi", "t": "event", "n": "tool:scrape", "p": { "engine": "static" } }
```

`k` is the site key, `t` is `pageview` or `event`, `n` is the path or event name, `p` is free-form JSON. Bots are flagged, not dropped, so they can be filtered in queries.

## Reading it

```bash
curl -H "authorization: Bearer $QUERY_TOKEN" \
  "https://kazoeru.<account>.workers.dev/api/summary?site=souk&days=7"
```

## What is deliberately missing

- No cookies, no client id, no cross-day visitor. A visitor is a day-salted hash, so "same person over a week" is unanswerable by construction.
- No WebSockets. Phase 3 only, if ever.
- No rollup job yet. `daily_rollup` exists so the shape does not change when it lands.
- No bot blocklist beyond a user-agent regex. Real filtering belongs in a scheduled task.
