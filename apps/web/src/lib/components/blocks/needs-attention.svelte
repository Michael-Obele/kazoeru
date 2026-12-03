<script lang="ts">
	import { resolve } from "$app/paths";

	let { rows }: { rows: { key: string; name: string }[] } = $props();
</script>

{#if rows.length > 0}
	<section
		aria-labelledby="needs-attention-title"
		class="rounded-xl border bg-card p-4 shadow-xs"
	>
		<h2 id="needs-attention-title" class="text-sm font-semibold">
			Needs attention
		</h2>
		<p class="mt-1 text-sm text-muted-foreground">
			These properties lost visitors or went quiet.
		</p>
		<ul class="mt-3 flex flex-wrap gap-x-4 gap-y-1">
			{#each rows as row (row.key)}
				<li>
					<a
						class="inline-flex items-center py-1 font-medium underline underline-offset-4 pointer-coarse:min-h-11"
						href={resolve("/[site]", { site: row.key })}
					>
						{row.name}
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}
