<script lang="ts">
	import type { Component } from "svelte";
	import { Card, CardContent, CardHeader, CardTitle } from "#lib/components/ui/card";

	let {
		label,
		value,
		note,
		title,
		icon: Icon,
	}: {
		label: string;
		value: string | number;
		note?: string;
		title?: string;
		icon?: Component<{ class?: string; "aria-hidden"?: "true" }>;
	} = $props();
</script>

<Card>
	<CardHeader>
		<CardTitle class="text-sm font-medium text-muted-foreground">{label}</CardTitle>
	</CardHeader>
	<CardContent>
		<p class="text-2xl font-semibold tabular-nums" {title}>{value}</p>
		{#if note}
			<p class="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
				{#if Icon}
					<Icon class="size-4 shrink-0" aria-hidden="true" />
				{/if}
				<span>{note}</span>
			</p>
		{/if}
	</CardContent>
</Card>
