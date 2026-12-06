<script lang="ts">
	import { resolve } from "$app/paths";
	import ActivityIcon from "@lucide/svelte/icons/activity";
	import BotIcon from "@lucide/svelte/icons/bot";
	import EyeIcon from "@lucide/svelte/icons/eye";
	import LockIcon from "@lucide/svelte/icons/lock";
	import RadarIcon from "@lucide/svelte/icons/radar";
	import ServerIcon from "@lucide/svelte/icons/server";
	import TerminalIcon from "@lucide/svelte/icons/terminal";
	import { Badge } from "#lib/components/ui/badge";
	import { Button } from "#lib/components/ui/button";
	import * as CodeBlock from "#lib/components/ui/code-block";

	const terminalSnippet = `curl -X POST https://kazoeru.<account>.workers.dev/collect \\
  -H 'content-type: application/json' \\
  -d '{"k":"zenpick","t":"pageview","n":"/pricing"}'`;

	// Split so the literal "</script" never appears in this module's source:
	// it would end the surrounding <script> element at parse time.
	const scriptClose = "</" + "script>";

	const pageSnippet = `<script defer
  src="https://kazoeru.<account>.workers.dev/kazo.js?k=zenpick">
${scriptClose}

window.kazo.track("signup", { plan: "pro" });`;

	const features = [
		{
			icon: RadarIcon,
			title: "One endpoint for everything",
			body: "A pageview, a tool call, an npm download: all of it lands on the same POST /collect. No SDK to version, no vendor to wait on.",
		},
		{
			icon: BotIcon,
			title: "People, not bots",
			body: "Crawlers are flagged on the way in and filtered out of every human count. The dashboard shows the bot number separately, to admins only.",
		},
		{
			icon: LockIcon,
			title: "Private by design",
			body: "A visitor is a day-salted hash. No cookie, no client id, no cross-day identity, so the same person tomorrow is not the same row.",
		},
		{
			icon: ServerIcon,
			title: "Yours to run",
			body: "A Cloudflare Worker writes to your Neon database. A SvelteKit dashboard reads it. You hold the keys, the data and the bill.",
		},
	];
</script>

<svelte:head>
	<title>Kazoeru · count people, not bots</title>
	<meta
		name="description"
		content="Self-hosted, privacy-first web analytics. One event endpoint for every project, and a dashboard that answers the only question that matters: is anyone but me using this?"
	/>
</svelte:head>

<div class="flex flex-col">
	<section class="border-b pb-14" aria-labelledby="hero-title">
		<Badge variant="outline" class="mb-6">Self-hosted analytics</Badge>
		<h1
			id="hero-title"
			class="max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl"
		>
			Count people, not bots.
		</h1>
		<p
			class="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg"
		>
			One event endpoint for everything you build. The Worker takes the
			events, the dashboard reads them, and every visitor is a day-salted
			hash with no cookie behind it.
		</p>
		<div class="mt-8 flex flex-wrap items-center gap-3">
			<Button href={resolve("/dashboard")} size="lg" class="min-h-11"
				>Open the dashboard</Button
			>
			<Button
				href={resolve("/login")}
				variant="outline"
				size="lg"
				class="min-h-11"
				>Sign in</Button
			>
		</div>

		<div class="mt-12 grid gap-6 border-t pt-8 sm:grid-cols-3">
			<div>
				<p
					class="text-xs font-medium tracking-wider text-muted-foreground uppercase"
				>
					Endpoints
				</p>
				<p class="mt-1 text-2xl font-semibold tracking-tight">1</p>
				<p class="mt-1 text-sm text-muted-foreground">
					POST /collect covers every project you run.
				</p>
			</div>
			<div>
				<p
					class="text-xs font-medium tracking-wider text-muted-foreground uppercase"
				>
					Cookies
				</p>
				<p class="mt-1 text-2xl font-semibold tracking-tight">0</p>
				<p class="mt-1 text-sm text-muted-foreground">
					Nothing is stored on the visitor's device.
				</p>
			</div>
			<div>
				<p
					class="text-xs font-medium tracking-wider text-muted-foreground uppercase"
				>
					Body cap
				</p>
				<p class="mt-1 text-2xl font-semibold tracking-tight">16 KB</p>
				<p class="mt-1 text-sm text-muted-foreground">
					A real cap, measured, not the header's word for it.
				</p>
			</div>
		</div>
	</section>

	<section class="border-b py-14" aria-labelledby="why-title">
		<h2
			id="why-title"
			class="text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
		>
			Small on purpose.
		</h2>
		<p class="mt-3 max-w-2xl text-muted-foreground">
			Most analytics tools answer questions you did not ask and pay for it
			with a cookie banner. This one answers one question well: is anyone
			but me using this?
		</p>

		<div
			class="mt-8 grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2"
		>
			{#each features as feature (feature.title)}
				<div class="bg-background p-6">
					<div
						class="grid size-9 place-items-center rounded-md border bg-muted text-foreground"
					>
						<feature.icon class="size-4" aria-hidden="true" />
					</div>
					<h3 class="mt-4 font-medium">{feature.title}</h3>
					<p class="mt-2 text-sm leading-relaxed text-muted-foreground">
						{feature.body}
					</p>
				</div>
			{/each}
		</div>
	</section>

	<section class="border-b py-14" aria-labelledby="how-title">
		<h2
			id="how-title"
			class="text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
		>
			Three steps, no installer.
		</h2>
		<ol class="mt-8 grid gap-8 sm:grid-cols-3">
			<li class="border-t pt-4">
				<span class="font-mono text-xs text-muted-foreground">01</span>
				<h3 class="mt-2 font-medium">Send an event</h3>
				<p class="mt-1 text-sm leading-relaxed text-muted-foreground">
					Post JSON to <code class="text-foreground">/collect</code>, or
					load <code class="text-foreground">/kazo.js</code> in a page.
				</p>
			</li>
			<li class="border-t pt-4">
				<span class="font-mono text-xs text-muted-foreground">02</span>
				<h3 class="mt-2 font-medium">The Worker does the rest</h3>
				<p class="mt-1 text-sm leading-relaxed text-muted-foreground">
					It drops unknown keys, flags bots, hashes the visitor and
					writes one row.
				</p>
			</li>
			<li class="border-t pt-4">
				<span class="font-mono text-xs text-muted-foreground">03</span>
				<h3 class="mt-2 font-medium">Read the answer</h3>
				<p class="mt-1 text-sm leading-relaxed text-muted-foreground">
					The dashboard turns rows into a verdict per property: active,
					quiet, shrinking or dead.
				</p>
			</li>
		</ol>

		<div class="mt-10 grid gap-4 lg:grid-cols-2">
			<CodeBlock.Root>
				<CodeBlock.Header>
					<CodeBlock.Title class="flex items-center gap-2">
						<TerminalIcon class="size-4" aria-hidden="true" />
						From a terminal
					</CodeBlock.Title>
					<CodeBlock.Actions>
						<CodeBlock.CopyButton value={terminalSnippet} class="size-11" />
					</CodeBlock.Actions>
				</CodeBlock.Header>
				<CodeBlock.Content code={terminalSnippet} />
			</CodeBlock.Root>

			<CodeBlock.Root>
				<CodeBlock.Header>
					<CodeBlock.Title class="flex items-center gap-2">
						<ActivityIcon class="size-4" aria-hidden="true" />
						From a page
					</CodeBlock.Title>
					<CodeBlock.Actions>
						<CodeBlock.CopyButton value={pageSnippet} class="size-11" />
					</CodeBlock.Actions>
				</CodeBlock.Header>
				<CodeBlock.Content code={pageSnippet} />
			</CodeBlock.Root>
		</div>
	</section>

	<section class="border-b py-14" aria-labelledby="vis-title">
		<h2
			id="vis-title"
			class="text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
		>
			You decide what the world sees.
		</h2>
		<p class="mt-3 max-w-2xl text-muted-foreground">
			Every property is public or private. Public ones show counts. The
			details stay with the admin.
		</p>

		<div
			class="mt-8 grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2"
		>
			<div class="bg-background p-6">
				<h3 class="flex items-center gap-2 font-medium">
					<EyeIcon class="size-4" aria-hidden="true" />
					Anyone can see
				</h3>
				<ul class="mt-3 space-y-2 text-sm text-muted-foreground">
					<li>Visitor counts for 7 and 30 days</li>
					<li>Top pages</li>
					<li>Last seen</li>
				</ul>
			</div>
			<div class="bg-background p-6">
				<h3 class="flex items-center gap-2 font-medium">
					<LockIcon class="size-4" aria-hidden="true" />
					Admin only
				</h3>
				<ul class="mt-3 space-y-2 text-sm text-muted-foreground">
					<li>Referrers, countries and devices</li>
					<li>Event names and props</li>
					<li>The raw event list</li>
				</ul>
			</div>
		</div>
	</section>

	<section class="py-14" aria-labelledby="cta-title">
		<div class="rounded-lg border bg-card p-8 sm:p-10">
			<h2
				id="cta-title"
				class="text-2xl font-semibold tracking-tight text-balance"
			>
				Add your first property.
			</h2>
			<p class="mt-2 max-w-xl text-muted-foreground">
				Sign up, add a property, then send one event with curl. The Worker
				learns a new key within a minute.
			</p>
			<div class="mt-6 flex flex-wrap gap-3">
				<Button href={resolve("/signup")} size="lg" class="min-h-11"
					>Create an account</Button
				>
				<Button
					href={resolve("/dashboard")}
					variant="outline"
					size="lg"
					class="min-h-11"
					>Browse the dashboard</Button
				>
			</div>
		</div>
	</section>
</div>
