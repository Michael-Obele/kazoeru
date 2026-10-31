<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->

# Kazoeru: project rules for agents

Kazoeru is a Bun-workspaces monorepo. `apps/api` is a Cloudflare Worker that only ingests events.
`apps/web` is the SvelteKit dashboard. `packages/shared` holds the Drizzle schema and the ingest
contract.

## Tech stack

- **Runtime and packages**: Bun (`bun`, `bunx`) is the only package manager and script runner. The
  Vite+ `vp` CLI drives dev, build, format, lint and test inside `apps/web`.
- **Framework**: SvelteKit 3 with Svelte 5 runes (`$state`, `$props`, `$derived`, `$effect`).
- **Styling**: Tailwind CSS v4 with the shadcn-svelte theme tokens in
  `apps/web/src/routes/layout.css`. Dark mode is class based (`.dark`) and driven by `mode-watcher`.
- **Database**: Drizzle ORM with `drizzle-orm/neon-http` against Neon Postgres. The schema lives in
  `packages/shared/src/schema.ts`; `apps/web/src/lib/server/db` is the client singleton. Prisma is
  NOT used here and must not be introduced.
- **Auth**: Better Auth with the `sveltekitCookies` plugin. `apps/web/src/hooks.server.ts` puts the
  session on `locals`, and `#lib/server/authz.ts` decides admin rights from `ADMIN_EMAILS`.
- **Icons**: `@lucide/svelte` only, imported per icon (`@lucide/svelte/icons/sun`). Never
  `lucide-svelte`. Use icons for status, direction or an affordance, not as decoration.
- **Components**: shadcn-svelte primitives installed with the CLI into
  `apps/web/src/lib/components/ui`. Never hand-write a primitive, and never edit a generated file to
  add app behaviour; wrap it instead.

## Data fetching and mutations

Mutations go through **remote functions**, not `+page.server.ts` actions.

- Remote modules live in `apps/web/src/lib/remote/` and are named `*.remote.ts`. Every export is
  re-exported by name from `src/lib/remote/index.ts` (never `export *`) so it stays discoverable.
- Flavours: `query` for reads, `form` for mutations that must work without JavaScript, `command`
  for scripted mutations with no form element.
- Forms bind their fields from the schema, e.g. `<input {...addSite.fields.name.as('text')} />`, and
  rely on native submission plus the built-in enhancement. Do not hand-roll an `async handleSubmit`.
- Validate every argument and every form body with **Valibot** (a Standard Schema). Use
  `preflight(schema)` for the client-side pass, and `invalid(issue.field(...))` for checks that can
  only run on the server.
- A field whose name starts with an underscore (`_password`) is never echoed back into the HTML.
- Reads may keep a `+page.server.ts` or `+layout.server.ts` `load`, and nothing else. A route module
  must never export `actions`.
- Inside a remote function, reach the request with `getRequestEvent()`. Never trust `url` or `params`
  from it for authorisation.

## Database access

- Change the schema in `packages/shared/src/schema.ts`, then `bun run db:generate` and
  `bun run db:migrate`.
- Server-only code stays in `#lib/server/*`. Remote functions run on the server, so they can import
  it; components cannot.

## Quality gate

- **Format only what you touched**: `vp fmt <file>`. Never format the whole project, it buries the
  real diff.
- **Check**: `bun check` in the touched app after substantive edits. Errors must go; warnings may
  stand.
- **Whole repo**: `vp check` at the root formats, lints and type checks together. It must exit 0
  before a commit: `.vite-hooks/pre-commit` runs `vp check --fix` through `vp staged`.
- **Generated primitives are out of scope**: `apps/web/src/lib/components/ui/**` is excluded from
  `vp check` (`fmt.ignorePatterns` and `lint.ignorePatterns` in the root `vite.config.ts`). The
  shadcn-svelte CLI owns those files, so never reformat, lint or hand-edit them.
- **Test**: `bun test` at the root runs every workspace.
- **Errors in the UI**: wrap async boundaries in `<svelte:boundary>` with a `failed` snippet, rather
  than letting a rejected promise blank the page.

## Svelte 5 runes

Use runes everywhere. Never `export let`, never `$:`.

- `$state(value)`, and `$state.raw` for large values that are swapped wholesale.
- `$props()` destructured: `let { data, children } = $props();`
- `$derived(expr)`, or `$derived.by(() => ...)` for multi-statement logic.
- `$effect` is for DOM and timers only, never for syncing state.
- Event attributes are plain properties: `onclick`, `onsubmit`, `onchange`.
- Use `$app/state`, not `$app/stores`.

Never use: `on:click`, `createEventDispatcher`, `<slot />`, `beforeUpdate`/`afterUpdate`,
`<svelte:component>`, `new Component()`, `$$props`, `$$restProps`, Svelte stores for component
state, or a top-level `let` as if it were reactive.

## Accessibility (AAA)

Every page must pass WCAG AAA: contrast on body text and on muted text, hit targets that are not
tiny, a heading order that matches the document, visible focus, and a label on every control. Audit
the page you changed before calling it done. No faint grey on grey.

## Styling

- **No gradients.** Solid colours, clear hierarchy, plain and professional.
- Use the semantic tokens (`bg-background`, `text-muted-foreground`, `border-border`,
  `bg-primary text-primary-foreground`). Never a raw hex or `hsl()` in a component.
- Check dark mode for every change: the header has a toggle, so a colour that only works in light
  mode is a bug.
- Responsive prefixes are fine (`sm:grid-cols-3`). Check narrow widths with the browser tools.

## Svelte inspector

Enabled in `apps/web/vite.config.ts`, inside the `sveltekit({...})` call. That is where this project
keeps its Svelte config, so `svelte.config.js` must not exist:

```js
vitePlugin: {
	inspector: {
		toggleKeyCombo: 'alt-x',
		showToggleButton: 'active',
		toggleButtonPos: 'bottom-left'
	}
}
```

## UI annotations (sv-agentation)

`sv-agentation` is mounted once in the root layout, dev and browser only, beside
`{@render children()}`. It turns a clicked element into a markdown note that can be pasted into an
agent prompt.

```svelte
{#if browser && dev}
	<Agentation toolbarPosition="bottom-right" outputMode="forensic" pauseAnimations clearOnCopy />
{/if}
```

## Key files

- `apps/web/src/lib/remote/` reads and mutations.
- `apps/web/src/lib/components/ui/` generated shadcn-svelte primitives.
- `apps/web/src/lib/components/` shared components in `blocks/`, route-specific ones in a folder
  named after the route.
- `apps/web/src/routes/` routes and their `load` functions only.
- `packages/shared/src/` schema and ingest contract.

## Working with a real browser

Do not trust a clean type check for a UI change. Open every page you touched through the browser
tools, in light and dark mode, and confirm it renders. If a page needs data to be meaningful, say so
instead of assuming the empty state covers it.

## Skills

Load the skill instead of improvising a workflow it already defines.

- Any work at all, or a question about what was decided before: `sepia`
- Any `.svelte` or `.svelte.ts` file: `svelte-code-writer`
- Before adding a dependency or an abstraction: `ponytail`
- New page or component in shadcn-svelte: `shadcn-sveltekit-design`
- Scraping or reading a page: `tomoshibi`
- Committing: `caveman-commit`. Reviewing a diff: `code-review`
