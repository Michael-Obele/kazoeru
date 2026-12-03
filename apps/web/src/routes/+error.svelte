<script lang="ts">
	import { page } from "$app/state";
	import PageError from "#lib/components/blocks/page-error.svelte";
	import { describeError } from "#lib/errors";

	// `data.user` is missing when the layout load itself failed, so read it with optional chaining.
	const view = $derived(describeError(page.status, Boolean(page.data?.user)));
</script>

<svelte:head>
	<title>{view.title} · Kazoeru</title>
</svelte:head>

<PageError
	as="h1"
	title={view.title}
	message={view.message}
	action={view.action}
	class="mt-8"
/>
<p class="mt-4 text-center text-xs text-muted-foreground">Error {page.status}</p>
