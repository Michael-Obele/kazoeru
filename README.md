# Kazoeru

Kazoeru (かぞえる, "to count") is one event endpoint for everything I build. A Cloudflare Worker takes the events. A SvelteKit dashboard reads them.

## Layout

This is a Bun workspaces monorepo. Three packages:

| Path              | What it is                                                                         |
| ----------------- | ---------------------------------------------------------------------------------- |
| `apps/api`        | Cloudflare Worker. Ingest only: `POST /collect`, `GET /kazo.js`, `GET /health`.    |
| `apps/web`        | SvelteKit dashboard on Netlify. Server rendered, Better Auth sessions.             |
| `packages/shared` | Drizzle schema, migrations, and the valibot collect contract. Both apps import it. |

The read-only copy of the plan sits in `docs/plan/`, and `docs/adr/` holds the decision records. Both are gitignored on purpose, because `AI-Plans/plans/self-hosted-analytics` is the source of truth.

## Prerequisites

- Bun
- A Neon database
- A Cloudflare account
- A Netlify account

## Setup

```bash
bun install
cp .env.example .env
# fill in DATABASE_URL, ORIGIN, BETTER_AUTH_SECRET, ADMIN_EMAILS and SALT
bun run db:migrate
```

Every package reads the one `.env` at the root.

## Dev commands

| Command                      | What it does                                 |
| ---------------------------- | -------------------------------------------- |
| `bun run dev:api`            | Worker under `wrangler dev`                  |
| `bun run dev:web`            | SvelteKit dev server                         |
| `bun run check`              | Type check and Svelte check in every package |
| `bun run db:generate`        | Write a migration from the shared schema     |
| `bun run db:migrate`         | Apply migrations to Neon                     |
| `bun run deploy:api`         | `wrangler deploy` the Worker                 |
| `bun scripts/smoke.ts [url]` | Five-call check of a running Worker          |
| `bun scripts/contrast.ts`    | WCAG AAA contrast check of the colour tokens |

`bun run a && b` does not chain in Bun, so each task is its own script. Run them one at a time.

## Deploy

The Worker needs two secrets:

```bash
bunx wrangler secret put DATABASE_URL
bunx wrangler secret put SALT
```

The dashboard is a Netlify site built from `netlify.toml` at the repo root. Set these as site environment variables in Netlify:

- `DATABASE_URL`
- `ORIGIN`
- `BETTER_AUTH_SECRET`
- `ADMIN_EMAILS`

There is no mail provider, so email verification is off: a new account can sign in straight away, and nothing marks an address as verified. Admin rights come from the `ADMIN_EMAILS` list and nothing else, so put your address there and sign up with it. Verification would need a `sendVerificationEmail` callback plus a mail service in `apps/web/src/lib/server/auth.ts`.

Netlify installs the workspace with `bun install` from the root and builds `apps/web`. Keep dashboard deploys batched, because the legacy free plan allows 300 build minutes a month.

## Add your first property

Sign up, then add the property from the form on the dashboard home page. Only an admin sees that form. New properties default to `public = false`, so tick the box when anonymous visitors should see the counts. The Worker learns a new key within 60 seconds, and events for an unknown key are dropped with a 204.

## Send an event

```bash
curl -X POST https://kazoeru.<account>.workers.dev/collect \
  -H 'content-type: application/json' \
  -d '{"k":"zenpick","t":"pageview","n":"/pricing"}'
```

`k` is the site key, `t` is `pageview` or `event`, `n` is the path or the event name, and the optional `p` is a small props object.

For browsers, load `/kazo.js` with the site key. It sends one pageview on load and exposes `window.kazo.track(name, props)` for named events:

```html
<script defer src="https://kazoeru.<account>.workers.dev/kazo.js?k=zenpick"></script>
```

Bots are flagged, not dropped, and the dashboard filters them out by default. Your own networks never land at all: put them in `IGNORE_CIDRS` and the Worker drops the request before hashing or inserting.

## What is public

Non-admins and anonymous visitors see only public properties, and only visitor counts, top pages and last seen. Referrers, countries, devices, event names, props and the raw event list are admin only.

A visitor is a day-salted hash. There are no cookies, no client id and no cross-day visitor, so "the same person over a week" is unanswerable by design.
