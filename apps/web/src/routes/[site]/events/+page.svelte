<script lang="ts">
	import { resolve } from "$app/paths";
	import * as Table from "#lib/components/ui/table";
	import type { PageProps } from "./$types";

	let { data }: PageProps = $props();

	function stamp(value: string): string {
		return value.slice(0, 19).replace("T", " ");
	}

	function json(value: unknown): string {
		if (value === null || value === undefined) return "";
		return JSON.stringify(value);
	}
</script>

<svelte:head>
	<title>Events · {data.site.name} · Kazoeru</title>
</svelte:head>

<nav class="text-sm text-muted-foreground">
	<a class="underline-offset-4 hover:underline" href={resolve("/")}
		>Properties</a
	>
	<span class="mx-1">/</span>
	<a
		class="underline-offset-4 hover:underline"
		href={resolve("/[site]", { site: data.site.key })}
	>
		{data.site.name}
	</a>
	<span class="mx-1">/</span>
	<span>events</span>
</nav>

<h1 class="mt-2 text-2xl font-semibold tracking-tight">Events</h1>
<p class="mt-1 text-sm text-muted-foreground">
	Event names over the last {data.days} days and the 50 newest raw rows, bots included.
</p>

<h2 class="mt-8 text-lg font-semibold">Names</h2>
{#if data.names.length === 0}
	<p class="mt-2 text-sm text-muted-foreground">
		No custom events in the last {data.days} days.
	</p>
{:else}
	<div class="mt-2 overflow-hidden rounded-xl border">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head>Name</Table.Head>
					<Table.Head class="text-right">Events</Table.Head>
					<Table.Head class="text-right">Visitors</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each data.names as row (row.name)}
					<Table.Row>
						<Table.Cell class="font-mono">{row.name}</Table.Cell>
						<Table.Cell class="text-right tabular-nums"
							>{row.views}</Table.Cell
						>
						<Table.Cell class="text-right tabular-nums"
							>{row.visitors}</Table.Cell
						>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
{/if}

<h2 class="mt-8 text-lg font-semibold">Recent</h2>
{#if data.events.length === 0}
	<p class="mt-2 text-sm text-muted-foreground">Nothing recorded yet.</p>
{:else}
	<div class="mt-2 overflow-hidden rounded-xl border">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head>When</Table.Head>
					<Table.Head>Kind</Table.Head>
					<Table.Head>Name</Table.Head>
					<Table.Head>Referrer</Table.Head>
					<Table.Head>Country</Table.Head>
					<Table.Head>Device</Table.Head>
					<Table.Head>Bot</Table.Head>
					<Table.Head>Props</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each data.events as event (event.id)}
					<Table.Row>
						<Table.Cell class="tabular-nums text-muted-foreground"
							>{stamp(event.ts)}</Table.Cell
						>
						<Table.Cell>{event.kind}</Table.Cell>
						<Table.Cell class="font-mono">{event.name}</Table.Cell>
						<Table.Cell class="max-w-40 truncate"
							>{event.referrer ?? "—"}</Table.Cell
						>
						<Table.Cell>{event.country ?? "—"}</Table.Cell>
						<Table.Cell>{event.device ?? "—"}</Table.Cell>
						<Table.Cell>{event.isBot ? "yes" : "no"}</Table.Cell>
						<Table.Cell
							class="max-w-64 truncate font-mono text-xs"
							title={json(event.props)}
						>
							{json(event.props)}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
{/if}
