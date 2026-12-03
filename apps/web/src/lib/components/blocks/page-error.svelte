<script lang="ts">
	import { Button } from "#lib/components/ui/button";
	import { cn } from "#lib/utils.js";

	let {
		title,
		message,
		action,
		onretry,
		class: className,
		as = "p",
	}: {
		title: string;
		message: string;
		action?: { label: string; href: string };
		onretry?: () => void;
		class?: string;
		/** `h1` for the error page itself; inside a page, a paragraph keeps heading order intact. */
		as?: "p" | "h1";
	} = $props();
</script>

<div
	role="alert"
	class={cn("rounded-xl border border-dashed p-10 text-center", className)}
>
	<svelte:element
		this={as}
		class={as === "h1" ? "text-2xl font-semibold tracking-tight" : "font-medium"}
	>
		{title}
	</svelte:element>
	<p class="mt-1 text-sm text-muted-foreground">{message}</p>
	{#if action || onretry}
		<div class="mt-4 flex flex-wrap justify-center gap-3">
			{#if action}
				<Button href={action.href} class="h-11 px-4">{action.label}</Button>
			{/if}
			{#if onretry}
				<Button variant="outline" class="h-11 px-4" onclick={onretry}>Try again</Button>
			{/if}
		</div>
	{/if}
</div>
