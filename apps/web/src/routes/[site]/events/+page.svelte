<script lang="ts">
	import { resolve } from "$app/paths";
	import BarList from "#lib/components/blocks/bar-list.svelte";
	import EmptyState from "#lib/components/blocks/empty-state.svelte";
	import { Card, CardContent, CardHeader, CardTitle } from "#lib/components/ui/card";
	import * as Table from "#lib/components/ui/table";
	import { groupTools, shortText } from "#lib/events";
	import type { PageProps } from "./$types";

	let { data }: PageProps = $props();

	const grouped = $derived(groupTools(data.names));

	const eventsHref = $derived(resolve("/[site]/events", { site: data.site.key }));

	const curl = $derived(
		`curl -X POST https://<your-worker>.workers.dev/collect -H 'content-type: application/json' -d '{"k":"${data.site.key}","t":"event","n":"tool:search"}'`,
	);

	function stamp(value: string): string {
		return value.slice(0, 19).replace("T", " ");
	}

	function day(value: string | null): string {
		return value === null ? "—" : value.slice(0, 10);
	}

	/** The full props JSON, or null when the event carried none. */
	function propsJson(value: unknown): string | null {
		if (value === null || value === undefined) return null;
		return JSON.stringify(value);
	}

	function valueLabel(value: string): string {
		return value === "" ? "(empty)" : value;
	}
</script>

<svelte:head>
	<title>Events · {data.site.name} · Kazoeru</title>
</svelte:head>

<nav class="text-sm text-muted-foreground">
	<a class="underline-offset-4 hover:underline" href={resolve("/")}>Properties</a>
	<span class="mx-1">/</span>
	<a class="underline-offset-4 hover:underline" href={resolve("/[site]", { site: data.site.key })}>
		{data.site.name}
	</a>
	<span class="mx-1">/</span>
	<span>events</span>
</nav>

<h1 class="mt-2 text-2xl font-semibold tracking-tight">Events</h1>
<p class="mt-1 text-sm text-muted-foreground">
	Custom events over the last {data.days} days, then the 50 newest raw rows, bots included.
	<a class="inline-flex min-h-11 items-center underline-offset-4 hover:underline" href={resolve("/[site]", { site: data.site.key })}>
		Back to {data.site.name}
	</a>
</p>

{#if data.names.length === 0 && data.events.length === 0}
	<EmptyState class="mt-8 p-6 text-left" title="No events yet">
		<p class="mt-2 text-sm text-muted-foreground">
			Send an event from your site and it appears here. This call records one named
			<code class="font-mono">tool:search</code> event for <code class="font-mono">{data.site.key}</code>:
		</p>
		<pre class="mt-3 overflow-x-auto rounded-md bg-muted p-3 text-xs"><code>{curl}</code></pre>
	</EmptyState>
{:else}
	<h2 class="mt-8 text-lg font-semibold">Event names</h2>
	{#if data.names.length === 0}
		<p class="mt-2 text-sm text-muted-foreground">
			No custom events in the last {data.days} days.
		</p>
	{:else}
		<div class="mt-2 overflow-hidden rounded-xl border">
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<!-- A scroll region must take focus so keyboard users can reach its overflow (WCAG 2.1.1). -->
			<div role="region" aria-label="Event names" tabindex="0" class="overflow-x-auto">
				<Table.Root>
					<Table.Header>
						<Table.Row>
							<Table.Head>Name</Table.Head>
							<Table.Head class="text-right">Views</Table.Head>
							<Table.Head class="text-right">Visitors</Table.Head>
							<Table.Head>Last seen</Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#if grouped.tools.length > 0}
							<Table.Row>
								<Table.Cell colspan={4} class="bg-muted font-semibold text-foreground">Tools</Table.Cell>
							</Table.Row>
							{#each grouped.tools as row (row.name)}
								{@render nameRow(row)}
							{/each}
						{/if}
						{#if grouped.other.length > 0}
							<Table.Row>
								<Table.Cell colspan={4} class="bg-muted font-semibold text-foreground">Events</Table.Cell>
							</Table.Row>
							{#each grouped.other as row (row.name)}
								{@render nameRow(row)}
							{/each}
						{/if}
					</Table.Body>
				</Table.Root>
			</div>
		</div>
		{#if data.truncated}
			<p class="mt-2 text-sm text-muted-foreground">Showing the top 50 event names.</p>
		{/if}
	{/if}

	<h2 class="mt-8 text-lg font-semibold">Props</h2>
	{#if data.selected === null}
		<p class="mt-2 text-sm text-muted-foreground">
			Select an event to see which props it carries.
		</p>
	{:else}
		<Card class="mt-2 min-w-0">
			<CardHeader>
				<CardTitle>
					<h3 class="font-mono text-base font-medium">Props for {data.selected}</h3>
				</CardTitle>
			</CardHeader>
			<CardContent class="min-w-0">
				{#if data.props.length === 0}
					<p class="text-sm text-muted-foreground">No props recorded for this event.</p>
				{:else}
					<div class="grid min-w-0 gap-4">
						{#each data.props as shape (shape.prop)}
							<section class="grid min-w-0 gap-2" aria-labelledby={`prop-${shape.prop}`}>
								<h4 id={`prop-${shape.prop}`} class="font-mono text-sm font-medium">{shape.prop}</h4>
								<BarList
									label={`Top values for ${shape.prop}`}
									mono
									bordered={false}
									unit="events"
									rows={shape.values.map((item) => ({ name: valueLabel(item.value), views: item.n }))}
								/>
							</section>
						{/each}
					</div>
				{/if}
			</CardContent>
		</Card>
	{/if}

	<h2 class="mt-8 text-lg font-semibold">Recent</h2>
	{#if data.events.length === 0}
		<p class="mt-2 text-sm text-muted-foreground">Nothing recorded yet.</p>
	{:else}
		<div class="mt-2 overflow-hidden rounded-xl border">
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<!-- A scroll region must take focus so keyboard users can reach its overflow (WCAG 2.1.1). -->
			<div role="region" aria-label="Recent events" tabindex="0" class="overflow-x-auto">
				<Table.Root>
					<Table.Header>
						<Table.Row>
							<Table.Head>When</Table.Head>
							<Table.Head>Kind</Table.Head>
							<Table.Head>Name</Table.Head>
							<Table.Head>Referrer</Table.Head>
							<Table.Head>Country</Table.Head>
							<Table.Head>Device</Table.Head>
							<Table.Head>Bot</Table.Head>
							<Table.Head>Props</Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each data.events as event (event.id)}
							{@const full = propsJson(event.props)}
							<Table.Row class="h-11">
								<Table.Cell class="tabular-nums text-muted-foreground">{stamp(event.ts)}</Table.Cell>
								<Table.Cell>{event.kind}</Table.Cell>
								<Table.Cell class="font-mono">{event.name}</Table.Cell>
								<Table.Cell class="max-w-40 truncate">{event.referrer ?? "—"}</Table.Cell>
								<Table.Cell>{event.country ?? "—"}</Table.Cell>
								<Table.Cell>{event.device ?? "—"}</Table.Cell>
								<Table.Cell>{event.isBot ? "yes" : "no"}</Table.Cell>
								<Table.Cell>
									{#if full === null}
										—
									{:else}
										<code class="font-mono text-xs" title={full}>{shortText(full, 120)}</code>
									{/if}
								</Table.Cell>
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			</div>
		</div>
	{/if}
{/if}

{#snippet nameRow(row: { name: string; views: number; visitors: number; lastSeen: string | null })}
	<Table.Row class="h-11">
		<Table.Cell>
			<a
				class="inline-flex min-h-11 items-center font-mono underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-ring aria-[current=true]:underline"
				href={`${eventsHref}?name=${encodeURIComponent(row.name)}`}
				aria-current={data.selected === row.name ? "true" : undefined}
			>
				{row.name}
			</a>
		</Table.Cell>
		<Table.Cell class="text-right tabular-nums">{row.views}</Table.Cell>
		<Table.Cell class="text-right tabular-nums">{row.visitors}</Table.Cell>
		<Table.Cell class="tabular-nums text-muted-foreground">{day(row.lastSeen)}</Table.Cell>
	</Table.Row>
{/snippet}
