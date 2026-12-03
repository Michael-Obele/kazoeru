<script lang="ts">
	import { navigating } from "$app/state";
	import { resolve } from "$app/paths";
	import Sparkline from "#lib/components/blocks/sparkline.svelte";
	import VerdictBadge from "#lib/components/blocks/verdict-badge.svelte";
	import VisibilityToggle from "#lib/components/blocks/visibility-toggle.svelte";
	import WatchButton from "#lib/components/blocks/watch-button.svelte";
	import { Badge } from "#lib/components/ui/badge";
	import * as Table from "#lib/components/ui/table";
	import * as Tooltip from "#lib/components/ui/tooltip";
	import { type SortKey, portfolioHref } from "#lib/portfolio";
	import { sparklineLabel } from "#lib/sparkline";
	import { formatChange, percentChange } from "#lib/series";
	import { verdictOf } from "#lib/verdict";
	import type { SiteRow } from "@kazoeru/shared/contract";

	let {
		sites,
		sparks,
		admin,
		signedIn,
		watched,
		sort,
	}: {
		sites: SiteRow[];
		sparks: Record<string, number[]>;
		admin: boolean;
		signedIn: boolean;
		watched: Set<string>;
		sort: SortKey;
	} = $props();

	// Watch and Visibility are optional, so the column count follows the viewer.
	const columnCount = $derived(6 + (signedIn ? 1 : 0) + (admin ? 3 : 0));

	function lastSeen(value: string | null): string {
		return value ? value.slice(0, 10) : "never";
	}

	// True while a sort or filter link is loading the next page of rows.
	const loading = $derived(navigating.to !== null);
</script>

{#if loading}
	<p role="status" class="sr-only">Loading properties</p>
{/if}
<Tooltip.Provider>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<!-- A scrollable table must take focus so keyboard users can scroll it (WCAG 2.1.1). -->
	<div
		class="mt-4 overflow-x-auto overscroll-contain rounded-xl border transition-opacity focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
		class:opacity-60={loading}
		aria-busy={loading ? "true" : undefined}
		role="region"
		aria-label="Properties"
		tabindex="0"
	>
		<Table.Root>
			<Table.Header>
				<Table.Row>
					{#if signedIn}
						<Table.Head class="w-10"></Table.Head>
					{/if}
					<Table.Head class="min-w-40">Property</Table.Head>
					<Table.Head>Status</Table.Head>
					{#if admin}
						<Table.Head class="hidden whitespace-nowrap lg:table-cell"
							>Trend 14d</Table.Head
						>
					{/if}
					<Table.Head class="hidden text-right whitespace-nowrap lg:table-cell"
						>Visitors 24h</Table.Head
					>
					<Table.Head class="hidden text-right whitespace-nowrap sm:table-cell"
						>Visitors 7d</Table.Head
					>
					<Table.Head class="text-right whitespace-nowrap">
						<span class="sm:hidden" aria-hidden="true">30d</span>
						<span class="sr-only sm:not-sr-only">Visitors 30d</span>
					</Table.Head>
					{#if admin}
						<Table.Head class="hidden text-right whitespace-nowrap xl:table-cell"
							>vs previous 30d</Table.Head
						>
						<Table.Head class="hidden xl:table-cell">Visibility</Table.Head>
					{/if}
					<Table.Head class="hidden text-right whitespace-nowrap lg:table-cell"
						>Last seen</Table.Head
					>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#if sites.length === 0}
					<Table.Row>
						<Table.Cell colspan={columnCount} class="py-6 text-center text-muted-foreground">
							No properties match this filter.
							<a
								class="inline-flex min-h-11 items-center px-3 font-medium underline underline-offset-4"
								href={portfolioHref(sort, null, resolve("/"))}
							>
								Show all kinds
							</a>
						</Table.Cell>
					</Table.Row>
				{/if}
				{#each sites as site (site.key)}
					<Table.Row>
						{#if signedIn}
							<Table.Cell class="px-2">
								<WatchButton
									siteKey={site.key}
									siteName={site.name}
									watched={watched.has(site.key)}
								/>
							</Table.Cell>
						{/if}
						<Table.Cell class="min-w-40 max-w-[22rem] px-2 whitespace-normal">
							<div class="flex flex-wrap items-center gap-2">
								<a
									class="font-medium break-words underline-offset-4 hover:underline"
									href={resolve("/[site]", {
										site: site.key,
									})}
								>
									{site.name}
								</a>
								<Badge variant="outline">{site.kind}</Badge>
							</div>
						</Table.Cell>
						<Table.Cell class="px-2">
							<VerdictBadge verdict={verdictOf(site)} />
						</Table.Cell>
						{#if admin}
							{@const series = sparks[site.key] ?? []}
							<Table.Cell class="hidden px-2 lg:table-cell">
								<Sparkline
									values={series}
									label={sparklineLabel(site.name, series)}
								/>
							</Table.Cell>
						{/if}
						<Table.Cell class="hidden px-2 text-right tabular-nums lg:table-cell"
							>{site.visitors1}</Table.Cell
						>
						<Table.Cell class="hidden px-2 text-right tabular-nums sm:table-cell"
							>{site.visitors7}</Table.Cell
						>
						<Table.Cell class="px-2 text-right tabular-nums"
							>{site.visitors30}</Table.Cell
						>
						{#if admin}
							<Table.Cell class="hidden px-2 text-right tabular-nums xl:table-cell">
								{@const delta = formatChange(
									percentChange(site.visitors30, site.previous30),
								)}
								{#if delta}
									<span
										class={delta.startsWith("-")
											? "text-destructive"
											: "text-foreground"}
									>
										{delta}
									</span>
								{:else}
									<span class="text-muted-foreground">—</span>
								{/if}
							</Table.Cell>
							<Table.Cell class="hidden px-2 xl:table-cell">
								<VisibilityToggle
									siteKey={site.key}
									isPublic={site.public}
								/>
							</Table.Cell>
						{/if}
						<Table.Cell
							class="hidden px-2 text-right tabular-nums text-muted-foreground lg:table-cell"
						>
							{lastSeen(site.lastSeen)}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
</Tooltip.Provider>
