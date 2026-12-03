<script lang="ts">
	import StarIcon from "@lucide/svelte/icons/star";
	import StarOffIcon from "@lucide/svelte/icons/star-off";
	import { toast } from "svelte-sonner";
	import { Button } from "#lib/components/ui/button";
	import { toggleWatch } from "#lib/remote";

	let {
		siteKey,
		siteName,
		watched,
	}: { siteKey: string; siteName: string; watched: boolean } = $props();

	// A remote form drives one element, so each row gets its own instance.
	const watch = $derived(toggleWatch.for(siteKey));

	$effect(() => {
		const success = watch.result?.success;
		if (success) toast.success(success);
	});
</script>

<form {...watch}>
	<input {...watch.fields.key.as("hidden", siteKey)} />
	<Button
		type="submit"
		variant="ghost"
		size="icon-sm"
		class="min-h-11 min-w-11 text-muted-foreground"
		aria-label={watched ? `Unwatch ${siteName}` : `Watch ${siteName}`}
		title={watched ? "Unwatch" : "Watch"}
	>
		{#if watched}
			<StarIcon class="fill-current" aria-hidden="true" />
		{:else}
			<StarOffIcon aria-hidden="true" />
		{/if}
	</Button>
</form>
