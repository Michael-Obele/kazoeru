<script lang="ts">
	import * as Table from "#lib/components/ui/table";

	// Rows and columns have no stable id and the table is replaced wholesale, so position is the key.

	let {
		caption,
		columns,
		rows,
	}: {
		caption: string;
		columns: string[];
		rows: (string | number)[][];
	} = $props();
</script>

<details class="mt-3 rounded-xl border bg-card">
	<summary
		class="flex min-h-11 cursor-pointer items-center px-4 text-sm font-medium underline-offset-4 hover:underline"
	>
		View as table
	</summary>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<!-- A scroll region must take focus so keyboard users can reach its overflow (WCAG 2.1.1). -->
	<div
		role="region"
		aria-label={caption}
		tabindex="0"
		class="max-h-80 overflow-auto overscroll-contain border-t p-2"
	>
		<Table.Root>
			<Table.Caption class="sr-only">{caption}</Table.Caption>
			<Table.Header>
				<Table.Row>
					{#each columns as column, index (index)}
						<Table.Head>{column}</Table.Head>
					{/each}
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each rows as row, index (index)}
					<Table.Row>
						{#each row as cell, cellIndex (cellIndex)}
							<Table.Cell class="tabular-nums">{cell}</Table.Cell>
						{/each}
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
</details>
