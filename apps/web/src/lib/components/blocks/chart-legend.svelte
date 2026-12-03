<script lang="ts">
	let {
		items,
	}: { items: { label: string; dashed: boolean; colorVar: string }[] } = $props();
</script>

<ul class="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
	{#each items as item (item.label)}
		<li class="flex items-center gap-2">
			<svg width="24" height="8" viewBox="0 0 24 8" aria-hidden="true">
				<line
					x1="0"
					y1="4"
					x2="24"
					y2="4"
					stroke={item.colorVar}
					stroke-width="2"
					stroke-dasharray={item.dashed ? "6 4" : undefined}
				/>
			</svg>
			<span class="text-foreground">{item.label}</span>
		</li>
	{/each}
</ul>
