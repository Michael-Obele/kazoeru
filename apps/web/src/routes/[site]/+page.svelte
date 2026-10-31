<script lang="ts">
	import { resolve } from "$app/paths";
	import { AreaChart } from "layerchart";
	import { Badge } from "#lib/components/ui/badge";
	import {
		Card,
		CardContent,
		CardHeader,
		CardTitle,
	} from "#lib/components/ui/card";
	import * as Table from "#lib/components/ui/table";
	import type { PageProps } from "./$types";

	let { data }: PageProps = $props();

	const RANGES = [7, 30, 90];

	type Point = { day: Date; views: number; visitors: number };

	// LayerChart infers a time scale from real Dates, so the YYYY-MM-DD strings are widened here.
	const chartData = $derived<Point[]>(
		(data.series ?? []).map((point) => ({
			day: new Date(`${point.day}T00:00:00Z`),
			views: point.views,
			visitors: point.visitors,
		})),
	);

	const pageCeiling = $derived(
		Math.max(1, ...data.pages.map((row) => row.views)),
	);

	function width(value: number, ceiling: number): string {
		return `${Math.round((value / ceiling) * 100)}%`;
	}

	const referrers = $derived(
		(data.stats?.referrers ?? []).map((row) => ({
			name: row.referrer,
			views: row.views,
		})),
	);

	function hour(value: string): string {
		return value.slice(0, 16).replace("T", " ");
	}

	const delta = $derived(
		data.site.previous30 === 0
			? null
			: Math.round(
					((data.site.visitors30 - data.site.previous30) /
						data.site.previous30) *
						100,
				),
	);
</script>

<svelte:head>
	<title>{data.site.name} · Kazoeru</title>
</svelte:head>

<nav class="text-sm text-muted-foreground">
	<a class="underline-offset-4 hover:underline" href={resolve("/")}
		>Properties</a
	>
	<span class="mx-1">/</span>
	<span class="text-foreground">{data.site.name}</span>
</nav>

<div class="mt-2 flex flex-wrap items-center gap-2">
	<h1 class="text-2xl font-semibold tracking-tight">{data.site.name}</h1>
	<Badge variant="outline">{data.site.kind}</Badge>
	{#if data.admin && !data.site.public}
		<Badge variant="secondary">private</Badge>
	{/if}
</div>

<div class="mt-6 grid gap-4 sm:grid-cols-3">
	<Card>
		<CardHeader>
			<CardTitle class="text-sm font-medium text-muted-foreground"
				>Visitors 7d</CardTitle
			>
		</CardHeader>
		<CardContent>
			<p class="text-2xl font-semibold tabular-nums">
				{data.site.visitors7}
			</p>
		</CardContent>
	</Card>
	<Card>
		<CardHeader>
			<CardTitle class="text-sm font-medium text-muted-foreground"
				>Visitors 30d</CardTitle
			>
		</CardHeader>
		<CardContent>
			<div class="flex flex-wrap items-center gap-2">
				<p class="text-2xl font-semibold tabular-nums">
					{data.site.visitors30}
				</p>
				{#if delta !== null}
					<Badge variant={delta < 0 ? "destructive" : "secondary"}>
						{delta > 0 ? "+" : ""}{delta}%
					</Badge>
				{/if}
			</div>
		</CardContent>
	</Card>
	<Card>
		<CardHeader>
			<CardTitle class="text-sm font-medium text-muted-foreground">
				{data.admin ? "Previous 30d" : "Last seen"}
			</CardTitle>
		</CardHeader>
		<CardContent>
			{#if data.admin}
				<p class="text-2xl font-semibold tabular-nums">
					{data.site.previous30}
				</p>
			{:else}
				<p class="text-2xl font-semibold tabular-nums">
					{data.site.lastSeen
						? data.site.lastSeen.slice(0, 10)
						: "never"}
				</p>
			{/if}
		</CardContent>
	</Card>
</div>

{#if data.series}
	<div class="mt-8 flex items-center justify-between gap-4">
		<h2 class="text-lg font-semibold">Traffic</h2>
		<div class="flex items-center gap-1 text-sm">
			{#each RANGES as range (range)}
				<a
					href="{resolve('/[site]', {
						site: data.site.key,
					})}?days={range}"
					class="rounded-md px-2 py-1 tabular-nums {range ===
					data.days
						? 'bg-secondary font-medium'
						: 'text-muted-foreground hover:text-foreground'}"
					aria-current={range === data.days ? "true" : undefined}
				>
					{range}d
				</a>
			{/each}
		</div>
	</div>

	{#if chartData.length === 0}
		<p
			class="mt-4 rounded-lg border border-dashed p-6 text-sm text-muted-foreground"
		>
			No pageviews in the last {data.days} days.
		</p>
	{:else}
		<div class="mt-2 h-64 w-full rounded-xl border bg-card p-4">
			<AreaChart
				data={chartData}
				x="day"
				y="views"
				series={[
					{
						key: "views",
						label: "Views",
						value: "views",
						color: "var(--chart-2)",
					},
					{
						key: "visitors",
						label: "Visitors",
						value: "visitors",
						color: "var(--chart-4)",
					},
				]}
				seriesLayout="overlap"
				legend
			/>
		</div>
	{/if}
{/if}

<h2 class="mt-8 text-lg font-semibold">Top pages</h2>
{#if data.pages.length === 0}
	<p class="mt-2 text-sm text-muted-foreground">
		Nothing recorded in the last {data.days} days.
	</p>
{:else}
	<ul class="mt-2 grid gap-3 rounded-xl border bg-card p-4">
		{#each data.pages as page (page.name)}
			<li>
				<div class="flex items-baseline justify-between gap-4 text-sm">
					<span class="truncate font-mono">{page.name}</span>
					<span class="shrink-0 tabular-nums text-muted-foreground">
						{page.views} views · {page.visitors} visitors
					</span>
				</div>
				<div class="mt-1 h-1.5 rounded-full bg-muted">
					<div
						class="h-full rounded-full bg-primary"
						style="width: {width(page.views, pageCeiling)}"
					></div>
				</div>
			</li>
		{/each}
	</ul>
{/if}

{#if data.admin && data.stats}
	{#snippet ranking(title: string, rows: { name: string; views: number }[])}
		<Card>
			<CardHeader>
				<CardTitle class="text-sm font-medium text-muted-foreground"
					>{title}</CardTitle
				>
			</CardHeader>
			<CardContent>
				{#if rows.length === 0}
					<p class="text-sm text-muted-foreground">None</p>
				{:else}
					<ul class="grid gap-1 text-sm">
						{#each rows as row (row.name)}
							<li class="flex justify-between gap-3">
								<span class="truncate">{row.name}</span>
								<span class="tabular-nums text-muted-foreground"
									>{row.views}</span
								>
							</li>
						{/each}
					</ul>
				{/if}
			</CardContent>
		</Card>
	{/snippet}

	<div class="mt-10 border-t pt-6">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<h2 class="text-lg font-semibold">Operator view</h2>
			<a
				class="text-sm underline underline-offset-4"
				href={resolve("/[site]/events", { site: data.site.key })}
			>
				All events
			</a>
		</div>

		<div class="mt-4 grid gap-4 sm:grid-cols-3">
			{@render ranking("Referrers", referrers)}
			{@render ranking("Countries", data.stats.countries)}
			{@render ranking("Devices", data.stats.devices)}
		</div>

		<div class="mt-6 grid gap-6 sm:grid-cols-2">
			<div>
				<h3 class="text-sm font-medium">Event names</h3>
				{#if data.stats.eventNames.length === 0}
					<p class="mt-2 text-sm text-muted-foreground">
						No custom events in the last {data.days} days.
					</p>
				{:else}
					<ul class="mt-2 grid gap-1 text-sm">
						{#each data.stats.eventNames as row (row.name)}
							<li class="flex justify-between gap-3">
								<span class="truncate font-mono"
									>{row.name}</span
								>
								<span class="tabular-nums text-muted-foreground"
									>{row.views}</span
								>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
			<div>
				<h3 class="text-sm font-medium">Bots</h3>
				<p class="mt-2 text-sm text-muted-foreground">
					{data.stats.bots} bot requests in the last {data.days} days,
					excluded from every number above.
				</p>
			</div>
		</div>

		<h3 class="mt-6 text-sm font-medium">Recent events</h3>
		{#if data.stats.recent.length === 0}
			<p class="mt-2 text-sm text-muted-foreground">Nothing yet.</p>
		{:else}
			<div class="mt-2 overflow-hidden rounded-xl border">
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
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each data.stats.recent as event (event.id)}
							<Table.Row>
								<Table.Cell
									class="tabular-nums text-muted-foreground"
									>{hour(event.ts)}</Table.Cell
								>
								<Table.Cell>{event.kind}</Table.Cell>
								<Table.Cell class="font-mono"
									>{event.name}</Table.Cell
								>
								<Table.Cell class="max-w-40 truncate"
									>{event.referrer ?? "—"}</Table.Cell
								>
								<Table.Cell>{event.country ?? "—"}</Table.Cell>
								<Table.Cell>{event.device ?? "—"}</Table.Cell>
								<Table.Cell
									>{event.isBot ? "yes" : "no"}</Table.Cell
								>
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			</div>
		{/if}
	</div>
{/if}
