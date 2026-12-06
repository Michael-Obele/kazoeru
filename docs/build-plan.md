# Kazoeru build plan

Source: `docs/plan/` (read-only copy of the AI-Plans `self-hosted-analytics` plan). Where this file and the plan disagree, the repo and `AGENTS.md` win, then this file, then the plan.

## 1. Where the repo stands (audited 2026-12-03)

`bun run check` 0 errors, `bun test` 13 pass, `vp check` clean on 51 files. Branch `main`, tree clean.

| Plan piece                                                                                       | State                      | Evidence                                                 |
| ------------------------------------------------------------------------------------------------ | -------------------------- | -------------------------------------------------------- |
| Phase 1: Worker ingest (`/collect`, `/kazo.js`, `/health`, IP ignore, bot flag, day-salted hash) | Built                      | `apps/api/src/index.ts`, `db.ts`, `db.test.ts` (9 tests) |
| Phase 1: Neon schema and migration                                                               | Built, apply state unknown | `packages/shared/drizzle/0000_*.sql`                     |
| Phase 2: portfolio table, property detail, events view                                           | Built, first draft         | `apps/web/src/routes/**`, pages are 300+ lines each      |
| Auth, admin vs public reads, watchlist, add-property form                                        | Built                      | Better Auth, remote functions, ADR 0004                  |
| Phase 1 "done when" (real rows from real sites)                                                  | Not proven                 | no deploy record                                         |
| Verification V1 to V6                                                                            | Not run                    |                                                          |
| Acceptance: "is anyone but me using this" in under 10 s                                          | Not met                    | no verdict, no status per row                            |
| Acceptance: MCP servers and npm packages on the same dashboard                                   | Not met                    | no emitter, no npm source                                |
| Phase 3 (rollup, retention, live panel, export)                                                  | Stub only                  | `scheduled()` returns                                    |

Defects found while auditing, each becomes a task below:

1. The Worker inserts any `k`, even one not in `sites`. Anyone can fill the 1 GB Neon free tier. (Task 3)
2. The 16 KB body cap trusts `content-length`. (Task 3)
3. `muted-foreground` is `oklch(0.556 0 0)` on white, about 4.6:1. AGENTS.md demands AAA (7:1). (Task 11)
4. Pages are 300+ lines with logic inline; `lib/components/blocks/` does not exist. (Task 7)
5. `eventNames` duplicates `topNames(..., 'event')`. (Task 3)
6. Sign-up redirect may land a user with no session. Re-check, fix only if real. (Task 2)

## 2. Global constraints (copied into every brief)

- Bun only. `vp` for fmt, lint, check. Never `npm`, never Prisma.
- No new dependency without the owner's yes. The connection is metered. shadcn-svelte components added by CLI are allowed.
- Svelte 5 runes only. No `export let`, `$:`, `on:click`, `<slot>`, stores for component state, `$app/stores`.
- Mutations are remote functions in `apps/web/src/lib/remote/*.remote.ts`, re-exported by name from `index.ts`. Reads stay in `+page.server.ts` or `+layout.server.ts`. No `actions`. Validate with Valibot.
- Primitives come from `apps/web/src/lib/components/ui` (shadcn-svelte CLI). Never hand-write or edit them. Wrap them in `lib/components/blocks/`.
- Icons: `@lucide/svelte/icons/<name>`, one import each. Colour: semantic tokens only. No gradients. No raw hex or `hsl()`.
- WCAG AAA: 7:1 body contrast, 44 px hit targets, visible focus, label on every control, heading order matches the document.
- Public view shows only visitor counts, top pages and last seen. Referrers, countries, devices, event names, props and raw events are admin only. Bots are excluded from every human count.
- Test first (red, then green). Run `vp fmt <file>` on touched files only. Run `bun run check` and `bun test` before reporting.
- Every `.svelte` file: run `npx @sveltejs/mcp svelte-autofixer <path>` before finishing. Fix every issue it names.
- One commit per task, Conventional Commits, no AI attribution, specific files only (no `git add -A`). Commit locally. Never push, never amend.
- Never read or print `.env`.

## 3. Design direction (ui-ux-pro-max, kept inside the existing system)

The search returned Minimalism and Swiss Style, density 8, motion 2, status green, Fira. The repo already has Inter and shadcn tokens, so keep those and take the rest.

- Dense, quiet, table first. One idea per screen: the verdict.
- Status never by colour alone. Badge text plus a Lucide icon plus colour.
- Motion: 150 to 200 ms hover and focus only. Nothing else moves. `prefers-reduced-motion` respected.
- Charts: area chart with a visible data table fallback, direct labels, no hue-only series.
- Every list has an empty state with the next action. Every async boundary has a `<svelte:boundary>` `failed` snippet.

## 4. How the work runs

Subagent-driven development, model `claude-haiku-4.5` for implementers and task reviewers, as requested.

1. I run `scripts/task-brief docs/build-plan.md N` and give the Haiku implementer the brief path, the report path, and nothing else.
2. Implementer works test first, commits, writes `.superpowers/sdd/task-N-report.md`, returns status.
3. I run `scripts/review-package BASE HEAD` and dispatch a Haiku task reviewer (spec and quality).
4. Fix loop until both verdicts pass. Then one line in `.superpowers/sdd/progress.md`.
5. Implementers run one at a time on one branch, `build/dashboard-v1`. Reviewers can overlap the next implementer only when the next task touches different files.
6. Every UI task also gets a browser check by me, light and dark, at 375, 768 and 1280 px. Haiku does not judge pixels.
7. Final whole-branch review at the end.

Haiku fit: logic tasks (2, 3, 4, 5, 12, 13, 14, 17) carry exact code and test cases, so they are transcription. UI tasks (6 to 11) name the exact components, props and classes. If a Haiku task returns BLOCKED twice, I split it or take it myself.

Weak spot, said once: the final whole-branch review on Haiku is the thinnest gate. Say so if you want that one review on a stronger model.

## 5. Milestones and gates

| Gate                | Tasks                 | Proof                                                          |
| ------------------- | --------------------- | -------------------------------------------------------------- |
| G0 Baseline         | 1                     | local Worker and web both take and show a test event           |
| G1 Safe ingest      | 2, 3, 4               | only known site keys insert, body cap real, tests green        |
| G2 Answer in 10 s   | 5, 6, 7, 8, 9, 10, 11 | verdict on every row, AAA pass, browser screenshots both modes |
| G3 More sources     | 12, 13, 14            | an MCP tool call and an npm package both show on the portfolio |
| G4 Live and trusted | 15, 16                | deployed, V1 to V6 pass on real traffic                        |
| G5 Optional         | 17, 18                | only after seven days of numbers I trust                       |

Stop rule from the plan: do not start G5 until G4 holds for seven days.

## 6. Owner steps (cannot be delegated)

| When           | Step                                                                                                                                                                |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Before Task 1  | Confirm `bun run db:migrate` may run against the Neon DB in `.env`. Default: yes, it is idempotent.                                                                 |
| Before Task 13 | List the npm packages to track, one `site key = package` pair each.                                                                                                 |
| Task 15        | `bunx wrangler login`, `bunx wrangler secret put DATABASE_URL`, `SALT`, set `IGNORE_CIDRS`. Add the Cloudflare rate-limit rule on `/collect`. Set Netlify env vars. |
| Task 16        | Add `static/_redirects` to ZenPick and test that a POST proxies. Own repo, not this one.                                                                            |

Defaults I will use unless you say otherwise: npm downloads stored in `daily_rollup` (name `npm:downloads`), "needs attention" computed at read time with no email cron, live panel and R2 export deferred.

---

## Tasks

### Task 1: Baseline smoke on a local stack

Goal: prove ingest and read work end to end before changing anything.

Files: `scripts/smoke.ts` (new), `README.md` (one line under Dev commands).

Steps:

1. Run `bun run db:migrate`. Report the result.
2. `scripts/smoke.ts <base-url>` (default `http://127.0.0.1:8787`) does, with `fetch`, and prints one line each, exiting 1 on any failure:
   - `GET /health` returns 200 `{ok:true}`.
   - `POST /collect` `{"k":"smoke-test","t":"event","n":"smoke"}` returns 204.
   - `POST /collect` `{}` returns 400.
   - `POST /collect` with a 20 KB body and `content-length` set returns 413.
   - `GET /kazo.js` returns 200 with `application/javascript`.
3. Start `bun run dev:api` in the background, run the script, stop it.

Done when: script exits 0 against `wrangler dev`, report lists the five lines. Expect the `smoke-test` insert to fail once Task 3 lands (unknown key). Task 3 updates this script.

### Task 2: Verify the sign-up path, fix only if broken

Files: `apps/web/src/lib/remote/auth.remote.ts`, `apps/web/src/lib/server/auth.ts`.

Steps:

1. Read `auth.ts`. State whether `signUpEmail` creates a session (Better Auth `autoSignIn` defaults true when `requireEmailVerification` is false).
2. If it does, change nothing and report that.
3. If it does not, redirect `signUp` to `/login` instead of `/`.

Done when: the report states the finding with the line of config that proves it. No test needed for a no-op.

### Task 3: Harden the Worker

Files: `apps/api/src/index.ts`, `apps/api/src/db.ts`, `apps/api/src/db.test.ts` (or new `known-sites.test.ts`), `scripts/smoke.ts`.

Spec:

1. New `createKnownSites(load: () => Promise<string[]>, ttlMs = 60_000, now = Date.now)` in `db.ts`. Returns `{ has(key): Promise<boolean> }`. Caches the loaded set for `ttlMs`. On `load` failure with a warm cache, serve the stale set. On failure with a cold cache, throw.
2. `collect()` calls it after validation and before hashing. Unknown key: return `204` with CORS and insert nothing. Known key: insert as today. The loader selects `sites.key` from Neon.
3. Body cap: read `await request.text()`, reject `413` if `text.length > MAX_BODY_BYTES`, then `JSON.parse` inside a try (invalid JSON is `400`). Keep the early `content-length` check as a cheap first gate.
4. Smoke script: `smoke-test` becomes an expected 204 that is dropped. Add a note that a real row needs a real key.

Tests (write first): cache hit within ttl calls `load` once; expiry reloads; stale served on failure; cold failure throws; unknown key is false; body of exactly 16 384 chars passes the cap, 16 385 is rejected.

Done when: `bun test` green, `bun run check` clean.

### Task 4: Remove the duplicate query and test the pure logic

Files: `apps/web/src/lib/server/queries.ts`, new `apps/web/src/lib/series.ts`, new `apps/web/src/lib/series.test.ts`.

Spec:

1. Delete `eventNames`. Callers use `topNames(key, days, "event", 50)`. Update `[site]/+page.server.ts` and `[site]/events/+page.server.ts`.
2. Move the zero-fill loop from `dailySeries` into `fillDays(rows, days, now)` in `series.ts` (pure, no DB). `dailySeries` calls it.
3. Add `percentChange(current, previous): number | null` (null when previous is 0) and move the two inline copies in the pages to it.

Tests first: `fillDays` pads gaps with zeros and keeps order; `fillDays` with no rows returns `days` zero points; `percentChange(150, 100)` is 50; `(0, 100)` is -100; `(5, 0)` is null.

Done when: no page defines its own change function, `bun test` and `bun run check` green.

### Task 5: Verdict logic

Files: new `apps/web/src/lib/verdict.ts`, `verdict.test.ts`. Add `visitors1: number` to `SiteRow` in `packages/shared/src/contract.ts` and to `siteAggregates` in `queries.ts` (`filter (where e.ts >= now() - interval '1 day')`).

Spec: `verdictOf(site: Pick<SiteRow, "visitors1"|"visitors7"|"visitors30"|"previous30"|"lastSeen">, now = Date.now()): Verdict` with
`type Verdict = "never" | "dead" | "quiet" | "active" | "growing" | "shrinking"`.
Rules in order:

1. `lastSeen === null` returns `never`.
2. `visitors30 === 0` returns `dead`.
3. `visitors30 < QUIET_BELOW` (constant `10`) returns `quiet`.
4. `previous30 > 0` and change at least `+25` returns `growing`; at most `-25` returns `shrinking`.
5. Else `active`.
   Export `VERDICT_LABEL` and `VERDICT_HINT` records (plain strings, e.g. `dead`: "No human visitor in 30 days").
   For non-admins `previous30` is 0, so growing and shrinking never appear for them. Document that in a comment.

Tests first: one case per rule, plus the boundaries 9 and 10 for quiet and exactly +25 and -25.

Done when: tests green. No UI in this task.

### Task 6: Portfolio page, the 10-second answer

Skills: `shadcn-sveltekit-design`. Install with the CLI if missing: `tooltip`, `skeleton` (`bunx shadcn-svelte@latest add tooltip skeleton`).

Files: `apps/web/src/routes/+page.svelte`, `+page.server.ts`, `queries.ts` (add `portfolioSparklines`), new `blocks/verdict-badge.svelte`, `blocks/sparkline.svelte`, `blocks/needs-attention.svelte`.

Spec:

1. Table columns: Property (name, key, kind badge), Status (`verdict-badge`), 14-day sparkline (admin only), 24 h, 7 d, 30 d, Change (admin only), Last seen, Watch (signed-in only).
2. `portfolioSparklines(): Promise<Record<string, number[]>>`: one grouped query, last 14 days of human visitors per site per day, zero-filled with `fillDays`. Admin only: the load calls it only when `admin` is true, and the column is not rendered for anonymous users, because the public surface is counts, top pages and last seen (a daily series is not public, see `[site]/+page.server.ts`).
3. `verdict-badge`: `Badge` plus Lucide icon plus text from `VERDICT_LABEL`. Icons: `never` circle-dashed, `dead` skull, `quiet` moon, `active` activity, `growing` trending-up, `shrinking` trending-down. Tooltip shows `VERDICT_HINT`. Status is never colour only.
4. `sparkline`: inline SVG polyline, `role="img"`, `aria-label="<name>: <n> visitors in 14 days"`, stroke `currentColor`, no animation.
5. `needs-attention` (admin only, above the table): sites whose verdict is `dead` or `shrinking` and `previous30 > 0`. Heading plus a list of links. Empty list renders nothing.
6. Sort by `?sort=visitors30|visitors7|name|lastSeen` and filter by `?kind=`. Links, not JS state. Active filter has `aria-current="true"`.
7. Table sits in `overflow-x-auto` with a visible focus ring on the wrapper (`tabindex="0"`, `role="region"`, labelled).
8. Add-property form stays admin only, moved to `blocks/add-site-form.svelte` in Task 7. Do not touch it here.
9. Empty state, loading skeleton, `<svelte:boundary>` with a `failed` snippet.

Done when: autofixer clean, `bun run check` clean, I confirm in the browser (light, dark, 375 px).

### Task 7: Extract blocks from the fat pages

Pure refactor. Behavior and markup unchanged.

Files: new `apps/web/src/lib/components/blocks/` with `add-site-form.svelte`, `stat-card.svelte`, `range-switch.svelte`, `bar-list.svelte`, `data-table-fallback.svelte`. Edit `+page.svelte`, `[site]/+page.svelte`, `[site]/events/+page.svelte`.

Spec: move, do not redesign. `bar-list` takes `{ rows: {name; views}[]; ceiling?: number; label: string }` and replaces the three inline bar loops. `range-switch` takes `{ ranges: number[]; current: number; href: (n) => string }` and renders links. Each moved block gets typed `$props()`.

Done when: before and after screenshots of all three pages match, `bun run check` clean, no page over 200 lines.

### Task 8: Property detail page

Files: `apps/web/src/routes/[site]/+page.svelte`, `+page.server.ts`, blocks from Task 7.

Spec:

1. Header: name, kind, verdict badge, public or private badge, watch button, admin visibility toggle.
2. Stat cards (`stat-card`): visitors 24 h, 7 d, 30 d with change vs previous 30 d (admin), last seen as a relative phrase plus the ISO date in `title`.
3. Area chart (LayerChart) of visitors per day. Under it, `data-table-fallback` in a `<details>` titled "View as table" with the same numbers. Chart has `aria-label` and a one-sentence trend summary above it ("Visitors are up 12% on the previous 30 days").
4. Top pages bar list. Admin only: referrers, countries, devices, bot count with a line explaining bots are excluded.
5. Anonymous users get stat cards and top pages only, as today.
6. Range switch 7, 30, 90 via `?days=`.

Done when: autofixer clean, check clean, browser check both modes, anonymous view verified in a private window with a public site.

### Task 9: Events view with props explorer

Files: `[site]/events/+page.svelte`, `+page.server.ts`, `queries.ts` (add `propBreakdown`).

Spec:

1. Admin only (keep the current guard).
2. Table of event names with count, visitors, last seen. `tool:` prefix events get a "Tool" group header.
3. `?name=<event>` selects one event. For it, `propBreakdown(site, name, days)` returns, for each of the top 5 prop keys, the top 5 values with counts. Query uses `jsonb_each_text(props)`; the event name is a bound parameter, never interpolated.
4. Raw recent events table, 50 rows, props shown in a `<code>` block truncated at 120 chars with the full text in `title`.
5. Empty state names the call that creates the first event: a short `curl` block.

Tests first: pure `groupTools(names)` helper in `lib/series.ts` (or `lib/events.ts`) splits `tool:*` from the rest.

Done when: check clean, browser check, SQL reviewed for injection.

### Task 10: Error, loading and empty states

Files: new `routes/+error.svelte`, `blocks/empty-state.svelte`, `blocks/page-error.svelte`; touch the three pages.

Spec: `+error.svelte` shows status, a one-line message, and a link home. 403 says the property is private and links to login when signed out. 404 says no such property. `empty-state` takes `{ icon; title; body; action? }`. Each page's async region uses `<svelte:boundary>` with `failed` using `page-error` and a retry `Button`.

Done when: visiting `/nope`, a private key as anonymous, and a forced throw all render the right state in light and dark.

### Task 11: AAA pass

Skills: `ui-ux-pro-max` (checklist), `fixing-accessibility`.

Files: `apps/web/src/routes/layout.css`, `+layout.svelte`, any block failing a check.

Spec:

1. Contrast: set light `--muted-foreground` so it reaches 7:1 on `--background` and on `--card` (start at `oklch(0.42 0 0)` and measure). Dark mode too. Check `--border` is not the only boundary for a control.
2. Add a skip link to `#main` as the first focusable element in `+layout.svelte`. `<main id="main" tabindex="-1">`.
3. Hit targets at least 44 px on touch for header buttons, theme toggle, watch buttons, range links.
4. Heading order: one `h1` per page, no skipped levels.
5. `prefers-reduced-motion`: no transitions beyond colour.
6. Compute contrast for every text and background token pair with a small `scripts/contrast.ts` (Bun, no dependency) that reads the hex-free oklch values and fails under 7:1. Keep it as a repo script.

Done when: `bun scripts/contrast.ts` exits 0, I walk every page by keyboard only, and screenshots in both modes show nothing clipped at 375 px.

### Task 12: Emitter for MCP servers and local tools

Files: new `packages/shared/src/emit.ts`, `emit.test.ts`, export `./emit` in `packages/shared/package.json`, short section in `README.md`.

Spec:

```ts
export interface EmitOptions {
  endpoint: string;
  key: string;
  timeoutMs?: number;
  fetch?: typeof fetch;
}
export function createEmitter(opts: EmitOptions): {
  event(name: string, props?: Record<string, unknown>): Promise<void>;
  tool<T>(name: string, run: () => Promise<T>, props?: Record<string, unknown>): Promise<T>;
};
```

- `event` posts `{k, t:"event", n:name, p:props}` to `${endpoint}/collect`, with an `AbortController` timeout (default 1000 ms). It never throws and never rejects.
- `tool` runs `run`, then emits `tool:<name>` with `{ ...props, ms, ok }` whether it succeeded or threw, and rethrows the original error. The emit is not awaited by the caller's result path.
- Props over `MAX_PROPS_JSON` are dropped to `{ truncated: true }`.
- No PII: document in a comment that callers must not pass user text.

Tests first (fake `fetch`): posts the right body; swallows a network error; swallows a timeout; `tool` reports `ok:false` and rethrows; oversize props are replaced.

Done when: tests green. The README shows a five-line MCP tool wrapper.

### Task 13: npm downloads as a data source

Needs the owner's package list (section 6).

Files: `packages/shared/src/schema.ts` (add nullable `npmPackage` to `sites`), generated migration via `bun run db:generate`, new `apps/api/src/npm.ts`, `npm.test.ts`, `apps/api/src/index.ts` (`scheduled`), `apps/api/wrangler.toml` (`[triggers] crons = ["15 3 * * *"]`), `queries.ts`, `add-site-form.svelte`.

Spec:

1. `fetchNpmDays(pkg, from, to, fetchFn)` calls `https://api.npmjs.org/downloads/range/<from>:<to>/<pkg>` and returns `{ day, downloads }[]`. Non-200 or bad JSON returns `[]`. The package name is URL-encoded and checked against `^(@[a-z0-9-~][a-z0-9-._~]*/)?[a-z0-9-~][a-z0-9-._~]*$`.
2. `scheduled()`: for every site with `npmPackage`, fetch the last 7 days and upsert into `daily_rollup` with `name = "npm:downloads"`, `views = downloads`, `visitors = 0` on conflict update. Seven days so a missed run heals.
3. `siteAggregates` for a site with `npmPackage` fills `visitors7` and `visitors30` from the rollup sum, and `SiteRow` gets `source: "events" | "npm"`. The portfolio shows the number with the unit "downloads" and a tooltip: "Raw tarball downloads. CI, mirrors and bots count. Not people."
4. The add-site form gets an optional "npm package" field, validated with the same regex.

Tests first (fake fetch): URL is built right; scoped names are encoded; a 500 returns `[]`; the regex refuses `../x` and `a b`.

Done when: tests green, migration committed, one real package shows on the portfolio locally.

### Task 14: Rollup and retention

Files: `apps/api/src/rollup.ts`, `scripts/verify-rollup.ts`, `index.ts` (`scheduled`).

Spec:

1. `rollupDay(db, day)`: for each `(site, name)` of human events on `day`, upsert `views` and `visitors` into `daily_rollup`. Idempotent.
2. `pruneRaw(db, olderThanDays = 90, exported: boolean)`: deletes raw events older than the cutoff only when `exported` is true or no R2 binding is configured. In this task there is no R2 binding, so it prunes.
3. `scheduled()` runs the npm job, then `rollupDay(yesterday)`, then `pruneRaw`. Each step is wrapped so one failure does not stop the next, and each logs one line.
4. `verify-rollup.ts` inserts 3 events under key `zz-verify`, rolls them, checks the rollup row, deletes its own rows. It refuses to run unless `DATABASE_URL` is set and the key starts with `zz-`.

Done when: the verify script passes against Neon, `bun run check` clean.

### Task 15: Deploy and first real data (owner steps in section 6)

Haiku prepares, owner executes the secrets.

Spec: write `docs/deploy.md` (untracked like `docs/plan`) with the exact command order, the Netlify variables, the `IGNORE_CIDRS` value format, and the rate-limit rule text. Then, after the owner reports done, run `scripts/smoke.ts https://kazoeru.<account>.workers.dev` and one real `curl` with a known key.

Done when: smoke passes against production and one row from a real site is visible on the dashboard.

### Task 16: Verification V1 to V6

I run this, not Haiku. Results go in `docs/verification.md`.

| #   | Check                                      | Pass                               |
| --- | ------------------------------------------ | ---------------------------------- |
| V1  | Visit a tracked site from my own network   | zero new visitors                  |
| V2  | 24 h visitors against Netlify and Fly logs | same order of magnitude after bots |
| V3  | `curl` with a Googlebot UA and an empty UA | `is_bot` true, hidden by default   |
| V4  | Load with uBlock on                        | still recorded                     |
| V5  | Burst of 200 requests                      | rate limit holds                   |
| V6  | Run the rollup, delete one raw row         | dashboard still correct            |

Gate G4 holds when V1 to V6 pass. Then wait seven days.

### Task 17: Live panel (deferred)

Do not brief until G4 has held for seven days. One Durable Object per site, WebSocket hibernation, polling fallback, incoming messages bill 20 to 1. Needs its own design pass and an ADR.

### Task 18: R2 export (deferred)

Do not brief until G4 has held for seven days. Weekly cron writes CSV to R2 before `pruneRaw` runs, then calls `pruneRaw(..., exported = true)`. `.env` already has S3-style keys, so check which R2 token they are before binding.

---

## 7. Out of scope

Self-hosting Umami, Plausible or Matomo. Paid anything. Email alerts. Moving DNS. ClickHouse. Cross-day visitor identity. Editing generated `ui/**` files.
