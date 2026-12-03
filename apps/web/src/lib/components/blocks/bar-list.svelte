<script lang="ts">
	let {
		rows,
		label,
		mono = false,
	}: {
		rows: { name: string; views: number; visitors?: number }[];
		label: string;
		mono?: boolean;
	} = $props();

	const ceiling = $derived(Math.max(1, ...rows.map((row) => row.views)));

	function share(views: number): string {
		return `${Math.round((views / ceiling) * 100)}%`;
	}
</script>

<ul aria-label={label} class="grid gap-3 rounded-xl border bg-card p-4">
	{#each rows as row (row.name)}
		<li>
			<div class="flex items-baseline justify-between gap-4 text-sm">
				<span class="min-w-0 truncate {mono ? 'font-mono' : ''}" title={row.name}>
					{row.name}
				</span>
				<span class="shrink-0 tabular-nums text-muted-foreground">
					{row.views} views{row.visitors === undefined ? "" : ` · ${row.visitors} visitors`}
				</span>
			</div>
			<div class="mt-1 h-1 rounded-full bg-muted" aria-hidden="true">
				<div class="h-full rounded-full bg-primary" style:width={share(row.views)}></div>
			</div>
		</li>
	{/each}
</ul>
