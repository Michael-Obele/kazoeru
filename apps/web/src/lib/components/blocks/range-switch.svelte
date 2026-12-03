<script lang="ts">
	let {
		ranges,
		current,
		href,
	}: { ranges: number[]; current: number; href: (n: number) => string } = $props();
</script>

<div class="flex items-center gap-1 text-sm">
	{#each ranges as range (range)}
		<a
			href={href(range)}
			class="rounded-md px-2 py-1 tabular-nums {range === current
				? 'bg-secondary font-medium'
				: 'text-muted-foreground hover:text-foreground'}"
			aria-current={range === current ? "true" : undefined}
		>
			{range}d
		</a>
	{/each}
</div>
