<script lang="ts">
	import { resolve } from "$app/paths";
	import AddSiteForm from "#lib/components/blocks/add-site-form.svelte";
	import EmptyState from "#lib/components/blocks/empty-state.svelte";
	import NeedsAttention from "#lib/components/blocks/needs-attention.svelte";
	import PageError from "#lib/components/blocks/page-error.svelte";
	import PortfolioControls from "#lib/components/blocks/portfolio-controls.svelte";
	import PortfolioTable from "#lib/components/blocks/portfolio-table.svelte";
	import { Badge } from "#lib/components/ui/badge";
	import type { PageProps } from "./$types";

	let { data }: PageProps = $props();

	const watched = $derived(new Set(data.watchlist));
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
	<EmptyState class="mt-8" title="No properties yet.">
		<p class="mt-1 text-sm text-muted-foreground">
			{#if data.admin}
				Add one below, then send pageviews to <code>/collect</code> with
				that key.
			{:else}
				Nothing has been published yet. Check back later.
			{/if}
		</p>
	</EmptyState>
{:else}
	{#if data.admin}
		<div class="mt-6">
			<NeedsAttention rows={data.attention} />
		</div>
	{/if}

	<PortfolioControls sort={data.sort} kind={data.kind} />

	<svelte:boundary
		onerror={(error) => console.error("portfolio table failed to render", error)}
	>
		<PortfolioTable
			sites={data.sites}
			sparks={data.sparks}
			admin={data.admin}
			signedIn={Boolean(data.user)}
			{watched}
			sort={data.sort}
		/>

		{#snippet failed(_error, reset)}
			<PageError
				class="mt-4 p-6"
				title="This table could not be drawn"
				message="Reload the page. If it keeps failing, check the server log."
				onretry={reset}
			/>
		{/snippet}
	</svelte:boundary>
{/if}

{#if data.admin}
	<AddSiteForm open={data.total === 0} />
{/if}
