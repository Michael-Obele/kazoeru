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
			class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-3 tabular-nums {range === current
				? 'bg-secondary font-medium'
				: 'text-muted-foreground hover:text-foreground'}"
			aria-current={range === current ? "true" : undefined}
		>
			{range}d
		</a>
	{/each}
</div>
