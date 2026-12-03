<script lang="ts">
	import { resolve } from "$app/paths";
	import { Card, CardContent, CardHeader, CardTitle } from "#lib/components/ui/card";
	import RecentEventsTable from "#lib/components/blocks/recent-events-table.svelte";
	import type { ReferrerRow, TopRow } from "@kazoeru/shared/contract";

	let {
		siteKey,
		days,
		stats,
	}: {
		siteKey: string;
		days: number;
		stats: {
			referrers: ReferrerRow[];
			countries: TopRow[];
			devices: TopRow[];
			eventNames: TopRow[];
			bots: number;
			recent: {
				id: number;
				ts: string;
				kind: string;
				name: string;
				referrer: string | null;
				country: string | null;
				device: string | null;
				isBot: boolean;
			}[];
		};
	} = $props();

	const referrers = $derived(
		stats.referrers.map((row) => ({ name: row.referrer, views: row.views })),
	);

</script>

{#snippet ranking(title: string, rows: { name: string; views: number }[])}
	<Card>
		<CardHeader>
			<CardTitle class="text-sm font-medium text-muted-foreground">{title}</CardTitle>
		</CardHeader>
		<CardContent>
			{#if rows.length === 0}
				<p class="text-sm text-muted-foreground">None</p>
			{:else}
				<ul class="grid gap-1 text-sm" aria-label={title}>
					{#each rows as row (row.name)}
						<li class="flex justify-between gap-3">
							<span class="truncate">{row.name}</span>
							<span class="tabular-nums text-muted-foreground">{row.views}</span>
						</li>
					{/each}
				</ul>
			{/if}
		</CardContent>
	</Card>
{/snippet}

<section class="mt-10 border-t pt-6" aria-labelledby="operator-heading">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<h2 id="operator-heading" class="text-lg font-semibold">Operator view</h2>
		<a
			class="inline-flex min-h-11 items-center text-sm underline underline-offset-4"
			href={resolve("/[site]/events", { site: siteKey })}
		>
			All events
		</a>
	</div>

	<div class="mt-4 grid gap-4 sm:grid-cols-3">
		{@render ranking("Referrers", referrers)}
		{@render ranking("Countries", stats.countries)}
		{@render ranking("Devices", stats.devices)}
	</div>

	<div class="mt-6 grid gap-6 sm:grid-cols-2">
		<div>
			<h3 class="text-sm font-medium">Event names</h3>
			{#if stats.eventNames.length === 0}
				<p class="mt-2 text-sm text-muted-foreground">
					No custom events in the last {days} days.
				</p>
			{:else}
				<ul class="mt-2 grid gap-1 text-sm" aria-label="Event names">
					{#each stats.eventNames as row (row.name)}
						<li class="flex justify-between gap-3">
							<span class="truncate font-mono">{row.name}</span>
							<span class="tabular-nums text-muted-foreground">{row.views}</span>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
		<div>
			<h3 class="text-sm font-medium">Bots</h3>
			<p class="mt-2 text-sm text-muted-foreground">
				{stats.bots} bot requests in the last {days} days, excluded from every number above.
			</p>
		</div>
	</div>

	<h3 class="mt-6 text-sm font-medium">Recent events</h3>
	{#if stats.recent.length === 0}
		<p class="mt-2 text-sm text-muted-foreground">Nothing yet.</p>
	{:else}
		<RecentEventsTable events={stats.recent} />
	{/if}
</section>
