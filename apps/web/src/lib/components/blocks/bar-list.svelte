<script lang="ts">
	import { countLabel } from "#lib/series";

	let {
		rows,
		label,
		mono = false,
		bordered = true,
		unit = "views",
	}: {
		/** `key` identifies a row in the each block. It defaults to `name`, and needs its own value when two rows can show the same name. */
		rows: { key?: string; name: string; views: number; visitors?: number }[];
		label: string;
		mono?: boolean;
		bordered?: boolean;
		unit?: string;
	} = $props();

	const ceiling = $derived(Math.max(1, ...rows.map((row) => row.views)));

	function share(views: number): string {
		return `${Math.round((views / ceiling) * 100)}%`;
	}
</script>

<ul
	aria-label={label}
	class={["grid min-w-0 gap-3", bordered && "rounded-xl border bg-card p-4"]}
>
	{#each rows as row (row.key ?? row.name)}
		<li class="min-w-0">
			<div class="flex min-w-0 items-baseline justify-between gap-4 text-sm">
				<span class="min-w-0 truncate {mono ? 'font-mono' : ''}" title={row.name}>
					{row.name}
				</span>
				<span class="shrink-0 tabular-nums text-muted-foreground">
					{countLabel(row.views, unit)}{row.visitors === undefined ? "" : ` · ${row.visitors} visitors`}
				</span>
			</div>
			<div class="mt-1 h-1 rounded-full bg-muted" aria-hidden="true">
				<div class="h-full rounded-full bg-primary" style:width={share(row.views)}></div>
			</div>
		</li>
	{/each}
</ul>
