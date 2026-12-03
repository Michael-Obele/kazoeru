<script lang="ts">
	import { sparklinePoints } from "#lib/sparkline";

	let { values, label }: { values: number[]; label: string } = $props();

	const WIDTH = 80;
	const HEIGHT = 24;
	const points = $derived(sparklinePoints(values, WIDTH, HEIGHT));
</script>

<svg
	width={WIDTH}
	height={HEIGHT}
	viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
	role="img"
	aria-label={label}
	class="shrink-0 text-primary"
>
	<polyline
		{points}
		fill="none"
		stroke="currentColor"
		stroke-width="1.5"
		stroke-linejoin="round"
	/>
</svg>
