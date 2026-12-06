<script lang="ts">
	import { resolve } from "$app/paths";
	import { Button } from "#lib/components/ui/button";
	import { type SortKey, portfolioHref, SITE_KINDS } from "#lib/portfolio";
	import type { SiteKind } from "@kazoeru/shared/contract";

	let { sort, kind }: { sort: SortKey; kind: SiteKind | null } = $props();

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
</script>

<div
	class="mt-6 flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-between"
>
	<nav aria-label="Filter by kind" class="flex flex-wrap items-center gap-2">
		<span class="text-sm font-medium text-foreground">Kind</span>
		{#each KIND_FILTERS as filter (filter.label)}
			{@const active = filter.kind === kind}
			<Button
				href={portfolioHref(sort, filter.kind, resolve("/dashboard"))}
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
			{@const active = option.key === sort}
			<Button
				href={portfolioHref(option.key, kind, resolve("/dashboard"))}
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
