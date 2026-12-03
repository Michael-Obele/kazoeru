<script lang="ts">
	import { navigating } from "$app/state";
	import { resolve } from "$app/paths";
	import { toast } from "svelte-sonner";
	import NeedsAttention from "#lib/components/blocks/needs-attention.svelte";
	import Sparkline from "#lib/components/blocks/sparkline.svelte";
	import VerdictBadge from "#lib/components/blocks/verdict-badge.svelte";
	import VisibilityToggle from "#lib/components/blocks/visibility-toggle.svelte";
	import WatchButton from "#lib/components/blocks/watch-button.svelte";
	import { Badge } from "#lib/components/ui/badge";
	import { Button } from "#lib/components/ui/button";
	import { Checkbox } from "#lib/components/ui/checkbox";
	import { Input } from "#lib/components/ui/input";
	import { Label } from "#lib/components/ui/label";
	import * as Select from "#lib/components/ui/select";
	import * as Table from "#lib/components/ui/table";
	import * as Tooltip from "#lib/components/ui/tooltip";
	import { addSite } from "#lib/remote";
	import { type SortKey, portfolioHref, SITE_KINDS } from "#lib/portfolio";
	import { sparklineLabel } from "#lib/sparkline";
	import { formatChange, percentChange } from "#lib/series";
	import { verdictOf } from "#lib/verdict";
	import type { PageProps } from "./$types";

	let { data }: PageProps = $props();

	const KINDS = ["site", "app", "mcp", "cli", "other"] as const;
	const KIND_ITEMS = KINDS.map((kind) => ({ value: kind, label: kind }));
	const watched = $derived(new Set(data.watchlist));

	const KIND_FILTERS = [
		{ kind: null, label: "All" },
		...SITE_KINDS.map((kind) => ({ kind, label: kind })),
	];

	const SORT_OPTIONS: { key: SortKey; label: string }[] = [
		{ key: "visitors30", label: "Visitors 30d" },
		{ key: "visitors7", label: "Visitors 7d" },
		{ key: "name", label: "Name" },
		{ key: "lastSeen", label: "Last seen" },
	];

	// Watch and Visibility are optional, so the column count follows the viewer.
	const columnCount = $derived(6 + (data.user ? 1 : 0) + (data.admin ? 3 : 0));

	// The form's own state is the source of truth, so a successful submit resets
	// the Select and Checkbox along with the native inputs.
	const kindField = addSite.fields.kind.as("select", "site");
	const publicField = addSite.fields.public.as("checkbox");
	const kind = $derived(kindField.value || "site");
	const isPublic = $derived(publicField.checked === true);

	/** bits-ui hands back a plain string; every option comes from `KINDS`, so narrow it back. */
	function setKind(value: string) {
		addSite.fields.kind.set(value as (typeof KINDS)[number]);
	}

	// Row forms (watch, visibility) toast from their own blocks.
	$effect(() => {
		const success = addSite.result?.success;
		if (success) toast.success(success);
	});

	function lastSeen(value: string | null): string {
		return value ? value.slice(0, 10) : "never";
	}

	// True while a sort or filter link is loading the next page of rows.
	const loading = $derived(navigating.to !== null);
</script>

<svelte:head>
	<title>Kazoeru</title>
</svelte:head>

<div class="flex flex-wrap items-end justify-between gap-3">
	<div>
		<h1 class="text-2xl font-semibold tracking-tight">Properties</h1>
		<p class="mt-1 text-sm text-muted-foreground">
			Human visitors only. Bots are counted separately and shown to
			admins.
		</p>
	</div>
	{#if data.admin && data.total > 0}
		<Badge variant="secondary">{data.total} tracked</Badge>
	{/if}
</div>

{#if data.total === 0}
	<div class="mt-8 rounded-xl border border-dashed p-10 text-center">
		<p class="text-sm font-medium">No properties yet.</p>
		<p class="mt-1 text-sm text-muted-foreground">
			{#if data.admin}
				Add one below, then send pageviews to <code>/collect</code> with
				that key.
			{:else}
				Nothing has been published yet. Check back later.
			{/if}
		</p>
	</div>
{:else}
	{#if data.admin}
		<div class="mt-6">
			<NeedsAttention rows={data.attention} />
		</div>
	{/if}

	<div
		class="mt-6 flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-between"
	>
		<nav aria-label="Filter by kind" class="flex flex-wrap items-center gap-2">
			<span class="text-sm font-medium text-foreground">Kind</span>
			{#each KIND_FILTERS as filter (filter.label)}
				{@const active = filter.kind === data.kind}
				<Button
					href={portfolioHref(data.sort, filter.kind, resolve("/"))}
					variant={active ? "default" : "outline"}
					size="sm"
					aria-current={active ? "true" : undefined}
					class="min-h-11 min-w-11 px-3"
				>
					{filter.label}
				</Button>
			{/each}
		</nav>
		<nav aria-label="Sort by" class="flex flex-wrap items-center gap-2">
			<span class="text-sm font-medium text-foreground">Sort by</span>
			{#each SORT_OPTIONS as option (option.key)}
				{@const active = option.key === data.sort}
				<Button
					href={portfolioHref(option.key, data.kind, resolve("/"))}
					variant={active ? "default" : "outline"}
					size="sm"
					aria-current={active ? "true" : undefined}
					class="min-h-11 min-w-11 px-3"
				>
					{option.label}
				</Button>
			{/each}
		</nav>
	</div>

	<svelte:boundary
		onerror={(error) => console.error("portfolio table failed to render", error)}
	>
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
							{#if data.user}
								<Table.Head class="w-10"></Table.Head>
							{/if}
							<Table.Head class="min-w-40">Property</Table.Head>
							<Table.Head>Status</Table.Head>
							{#if data.admin}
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
							{#if data.admin}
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
						{#if data.sites.length === 0}
							<Table.Row>
								<Table.Cell
									colspan={columnCount}
									class="py-6 text-center text-muted-foreground"
								>
									No properties match this filter.
									<a
										class="inline-flex min-h-11 items-center px-3 font-medium underline underline-offset-4"
										href={portfolioHref(data.sort, null, resolve("/"))}
									>
										Show all kinds
									</a>
								</Table.Cell>
							</Table.Row>
						{/if}
						{#each data.sites as site (site.key)}
							<Table.Row>
								{#if data.user}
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
								{#if data.admin}
									{@const series = data.sparks[site.key] ?? []}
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
								{#if data.admin}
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

		{#snippet failed(_error, reset)}
			<div class="mt-4 rounded-xl border border-dashed p-6 text-center">
				<p class="text-sm font-medium">This table could not be drawn.</p>
				<div class="mt-3">
					<Button variant="outline" class="min-h-11 min-w-11 px-3" onclick={reset}
						>Try again</Button
					>
				</div>
			</div>
		{/snippet}
	</svelte:boundary>
{/if}

{#if data.admin}
	<details
		class="mt-8 rounded-xl border bg-card p-4"
		open={data.total === 0}
	>
		<summary class="cursor-pointer text-sm font-medium"
			>Add property</summary
		>

		<form {...addSite} class="mt-4 flex flex-col gap-4">
			<div class="flex flex-col gap-2">
				<Label for="key">Key</Label>
				<Input
					id="key"
					placeholder="souk"
					{...addSite.fields.key.as("text")}
				/>
				<p class="text-xs text-muted-foreground">
					Lowercase letters, digits and dashes.
				</p>
				{#each addSite.fields.key.issues() ?? [] as issue, index (index)}
					<p class="text-xs text-destructive">{issue.message}</p>
				{/each}
			</div>
			<div class="flex flex-col gap-2">
				<Label for="name">Name</Label>
				<Input
					id="name"
					placeholder="Souk"
					{...addSite.fields.name.as("text")}
				/>
				{#each addSite.fields.name.issues() ?? [] as issue, index (index)}
					<p class="text-xs text-destructive">{issue.message}</p>
				{/each}
			</div>
			<div class="flex flex-wrap items-end gap-x-6 gap-y-3">
				<div class="flex flex-col gap-2">
					<Label for="kind">Kind</Label>
					<Select.Root
						type="single"
						name={kindField.name}
						items={KIND_ITEMS}
						value={kind}
						onValueChange={setKind}
					>
						<Select.Trigger
							id="kind"
							class="w-48"
							aria-invalid={kindField["aria-invalid"]}
						>
							<Select.Value placeholder="Select a kind" />
						</Select.Trigger>
						<Select.Content>
							{#each KIND_ITEMS as item (item.value)}
								<Select.Item
									value={item.value}
									label={item.label}
								>
									{item.label}
								</Select.Item>
							{/each}
						</Select.Content>
					</Select.Root>
				</div>

				<div class="flex h-9 items-center gap-2">
					<Checkbox
						id="public"
						name={publicField.name}
						aria-invalid={publicField["aria-invalid"]}
						checked={isPublic}
						onCheckedChange={(checked) =>
							addSite.fields.public.set(checked)}
					/>
					<Label for="public" class="font-normal">
						Public (visible to everyone)
					</Label>
				</div>
			</div>

			<div>
				<Button type="submit">Add property</Button>
			</div>
		</form>
	</details>
{/if}
