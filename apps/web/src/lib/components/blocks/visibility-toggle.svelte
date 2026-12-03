<script lang="ts">
	import { toast } from "svelte-sonner";
	import { setVisibility } from "#lib/remote";

	let { siteKey, isPublic }: { siteKey: string; isPublic: boolean } =
		$props();

	// A remote form drives one element, so each row gets its own instance.
	const visibility = $derived(setVisibility.for(siteKey));

	$effect(() => {
		const success = visibility.result?.success;
		if (success) toast.success(success);
	});
</script>

<form {...visibility}>
	<input {...visibility.fields.key.as("hidden", siteKey)} />
	<input {...visibility.fields.public.as("hidden", !isPublic)} />
	<button
		type="submit"
		class="text-xs whitespace-nowrap text-muted-foreground underline underline-offset-4 hover:text-foreground"
	>
		{isPublic ? "public · make private" : "private · make public"}
	</button>
</form>
