<script lang="ts">
	import { resolve } from "$app/paths";
	import { AreaChart } from "layerchart";
	import BarList from "#lib/components/blocks/bar-list.svelte";
	import ChartLegend from "#lib/components/blocks/chart-legend.svelte";
	import DataTableFallback from "#lib/components/blocks/data-table-fallback.svelte";
	import EmptyState from "#lib/components/blocks/empty-state.svelte";
	import OperatorView from "#lib/components/blocks/operator-view.svelte";
	import PageError from "#lib/components/blocks/page-error.svelte";
	import RangeSwitch from "#lib/components/blocks/range-switch.svelte";
	import StatCard from "#lib/components/blocks/stat-card.svelte";
	import VerdictBadge from "#lib/components/blocks/verdict-badge.svelte";
	import VisibilityToggle from "#lib/components/blocks/visibility-toggle.svelte";
	import WatchButton from "#lib/components/blocks/watch-button.svelte";
	import { Badge } from "#lib/components/ui/badge";
	import { formatChange, percentChange, relativeTime } from "#lib/series";
	import { trendSummary } from "#lib/summary";
	import { verdictOf } from "#lib/verdict";
	import ChartNoAxesColumnIcon from "@lucide/svelte/icons/chart-no-axes-column";
	import MinusIcon from "@lucide/svelte/icons/minus";
	import TrendingDownIcon from "@lucide/svelte/icons/trending-down";
	import TrendingUpIcon from "@lucide/svelte/icons/trending-up";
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

	const tableRows = $derived(
		(data.series ?? []).map((point) => [point.day, point.views, point.visitors]),
	);

	const summary = $derived(
		trendSummary({
			visitors30: data.site.visitors30,
			previous30: data.site.previous30,
			days: data.days,
			series: data.series,
			admin: data.admin,
		}),
	);

	const delta = $derived(percentChange(data.site.visitors30, data.site.previous30));

	const trend = $derived(
		delta === null || !data.admin
			? null
			: {
					note: `${formatChange(delta)} vs previous 30d`,
					icon: delta > 0 ? TrendingUpIcon : delta < 0 ? TrendingDownIcon : MinusIcon,
				},
	);

	const lastSeenLabel = $derived(relativeTime(data.site.lastSeen));

	// Drawn by hand under the chart: the library legend is a 16 px toggle, too small to hit.
	const CHART_LEGEND = [
		{ label: "Visitors", dashed: false, strokeClass: "stroke-primary" },
		{ label: "Views", dashed: true, strokeClass: "stroke-muted-foreground" },
	];
</script>

<svelte:head>
	<title>{data.site.name} · Kazoeru</title>
</svelte:head>

<nav class="text-sm text-muted-foreground" aria-label="Breadcrumb">
	<a class="underline-offset-4 hover:underline" href={resolve("/dashboard")}>Properties</a>
	<span class="mx-1">/</span>
	<span class="text-foreground">{data.site.name}</span>
</nav>

<div class="mt-2 flex flex-wrap items-center gap-2">
	<h1 class="text-2xl font-semibold tracking-tight">{data.site.name}</h1>
	<Badge variant="outline">{data.site.kind}</Badge>
	<VerdictBadge verdict={verdictOf(data.site)} />
	{#if data.admin}
		{#if data.site.public}
			<Badge variant="outline">public</Badge>
		{:else}
			<Badge variant="secondary">private</Badge>
		{/if}
	{/if}
</div>

<p class="mt-1 text-sm text-muted-foreground" title={data.site.lastSeen ?? undefined}>
	Last seen {lastSeenLabel}
</p>

<div class="mt-3 flex flex-wrap items-center gap-3">
	{#if data.user}
		<WatchButton siteKey={data.site.key} siteName={data.site.name} watched={data.watched} />
	{/if}
	{#if data.admin}
		<VisibilityToggle siteKey={data.site.key} isPublic={data.site.public} />
	{/if}
</div>

<div class="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
	<StatCard label="Visitors 24h" value={data.site.visitors1} />
	<StatCard label="Visitors 7d" value={data.site.visitors7} />
	<StatCard
		label="Visitors 30d"
		value={data.site.visitors30}
		note={trend?.note}
		icon={trend?.icon}
	/>
	{#if data.admin}
		<StatCard label="Previous 30d" value={data.site.previous30} />
	{:else}
		<StatCard label="Last seen" value={lastSeenLabel} title={data.site.lastSeen ?? undefined} />
	{/if}
</div>

{#snippet rangeSwitch()}
	<RangeSwitch
		ranges={RANGES}
		current={data.days}
		href={(range) => `${resolve("/[site]", { site: data.site.key })}?days=${range}`}
	/>
{/snippet}

{#if data.series}
	<div class="mt-8 flex items-center justify-between gap-4">
		<h2 class="text-lg font-semibold">Traffic</h2>
		{@render rangeSwitch()}
	</div>

	<p class="mt-2 text-sm text-foreground">{summary}</p>

	{#if chartData.length === 0}
		<EmptyState
			class="mt-4 rounded-lg p-6 text-left"
			icon={ChartNoAxesColumnIcon}
			title={`No pageviews in the last ${data.days} days.`}
		/>
	{:else}
		<svelte:boundary
			onerror={(error) => console.error("property chart failed to render", error)}
		>
			<div class="mt-2 rounded-xl border bg-card p-4">
				<div role="img" aria-label={summary} class="h-64 w-full">
					<AreaChart
						data={chartData}
						x="day"
						y="views"
						series={[
							{
								key: "visitors",
								label: "Visitors",
								value: "visitors",
								color: "var(--primary)",
								props: {
									fill: "var(--primary)",
									fillOpacity: 0.12,
									line: { class: "fill-none stroke-primary stroke-2" },
								},
							},
							{
								key: "views",
								label: "Views",
								value: "views",
								color: "var(--muted-foreground)",
								props: {
									fill: "none",
									fillOpacity: 0,
									line: {
										class: "fill-none stroke-muted-foreground stroke-2 [stroke-dasharray:6_4]",
									},
								},
							},
						]}
						seriesLayout="overlap"
						legend={false}
					/>
				</div>
				<ChartLegend items={CHART_LEGEND} />
			</div>

			{#snippet failed(_error, reset)}
				<PageError
					class="mt-2 p-6"
					title="The chart could not be drawn"
					message="Try again in a moment."
					onretry={reset}
				/>
			{/snippet}
		</svelte:boundary>
		<DataTableFallback
			caption="Daily views and visitors"
			columns={["Day", "Views", "Visitors"]}
			rows={tableRows}
		/>
	{/if}
{/if}

<div class="mt-8 flex items-center justify-between gap-4">
	<h2 class="text-lg font-semibold">Top pages</h2>
	{#if !data.admin}
		{@render rangeSwitch()}
	{/if}
</div>
{#if data.pages.length === 0}
	<p class="mt-2 text-sm text-muted-foreground">
		Nothing recorded in the last {data.days} days.
	</p>
{:else}
	<div class="mt-2">
		<BarList label="Top pages" rows={data.pages} mono />
	</div>
{/if}

{#if data.admin && data.stats}
	<svelte:boundary
		onerror={(error) => console.error("operator view failed to render", error)}
	>
		<OperatorView siteKey={data.site.key} days={data.days} stats={data.stats} />

		{#snippet failed(_error, reset)}
			<PageError
				class="mt-8 p-6"
				title="The operator view could not be drawn"
				message="Try again in a moment."
				onretry={reset}
			/>
		{/snippet}
	</svelte:boundary>
{/if}
