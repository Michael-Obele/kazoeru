<script lang="ts">
	import { Card, CardContent, CardHeader, CardTitle } from "#lib/components/ui/card";

	let { label, value }: { label: string; value: string | number } = $props();
</script>

<Card>
	<CardHeader>
		<CardTitle class="text-sm font-medium text-muted-foreground">{label}</CardTitle>
	</CardHeader>
	<CardContent>
		<p class="text-2xl font-semibold tabular-nums">{value}</p>
	</CardContent>
</Card>
