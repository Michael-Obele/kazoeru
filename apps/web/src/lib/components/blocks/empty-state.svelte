<script lang="ts">
	import type { Component, Snippet } from "svelte";
	import { cn } from "#lib/utils.js";

	let {
		icon: Icon,
		title,
		body,
		class: className,
		children,
	}: {
		icon?: Component;
		title: string;
		body?: string;
		class?: string;
		children?: Snippet;
	} = $props();
</script>

<!-- The title is a paragraph, not a heading, so the page keeps its own heading order. -->
<div class={cn("rounded-xl border border-dashed p-10 text-center", className)}>
	{#if Icon}
		<Icon class="mx-auto size-6 text-muted-foreground" aria-hidden="true" />
	{/if}
	<p class={cn("font-medium", Icon && "mt-3")}>{title}</p>
	{#if body}
		<p class="mt-1 text-sm text-muted-foreground">{body}</p>
	{/if}
	{#if children}
		{@render children()}
	{/if}
</div>
