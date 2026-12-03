<script lang="ts">
	/** `strokeClass` is a Tailwind stroke utility such as `stroke-primary`, so the colour follows the theme tokens. */
	let {
		items,
	}: { items: { label: string; dashed: boolean; strokeClass: string }[] } = $props();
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
					class={item.dashed ? `${item.strokeClass} [stroke-dasharray:6_4]` : item.strokeClass}
					stroke-width="2"
				/>
			</svg>
			<span class="text-foreground">{item.label}</span>
		</li>
	{/each}
</ul>
