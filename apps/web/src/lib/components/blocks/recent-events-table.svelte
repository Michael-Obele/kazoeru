<script lang="ts">
	import * as Table from "#lib/components/ui/table";
	import { shortText } from "#lib/events";
	import { stamp } from "#lib/series";

	let {
		events,
		showProps = false,
	}: {
		events: {
			id: number;
			ts: string;
			kind: string;
			name: string;
			referrer: string | null;
			country: string | null;
			device: string | null;
			isBot: boolean;
			props?: unknown;
		}[];
		/** The events page shows the props column and seconds; the operator view shows neither. */
		showProps?: boolean;
	} = $props();

	/** The full props JSON, or null when the event carried none. */
	function propsJson(value: unknown): string | null {
		if (value === null || value === undefined) return null;
		return JSON.stringify(value);
	}
</script>

<!-- A scroll region must take focus so keyboard users can reach its overflow (WCAG 2.1.1). -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	role="region"
	aria-label="Recent events"
	tabindex="0"
	class="mt-2 overflow-x-auto rounded-xl border"
>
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
				{#if showProps}
					<Table.Head>Props</Table.Head>
				{/if}
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#each events as event (event.id)}
				{@const full = propsJson(event.props)}
				<Table.Row class="h-11">
					<Table.Cell class="tabular-nums text-muted-foreground">{stamp(event.ts, showProps)}</Table.Cell>
					<Table.Cell>{event.kind}</Table.Cell>
					<Table.Cell class="font-mono">{event.name}</Table.Cell>
					<Table.Cell class="max-w-40 truncate">{event.referrer ?? "—"}</Table.Cell>
					<Table.Cell>{event.country ?? "—"}</Table.Cell>
					<Table.Cell>{event.device ?? "—"}</Table.Cell>
					<Table.Cell>{event.isBot ? "yes" : "no"}</Table.Cell>
					{#if showProps}
						<Table.Cell>
							{#if full === null}
								—
							{:else}
								<code class="font-mono text-xs" title={full}>{shortText(full, 120)}</code>
							{/if}
						</Table.Cell>
					{/if}
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>
</div>
