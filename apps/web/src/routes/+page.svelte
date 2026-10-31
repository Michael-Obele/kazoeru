<script lang="ts">
	import { resolve } from "$app/paths";
	import { toast } from "svelte-sonner";
	import { Badge } from "#lib/components/ui/badge";
	import { Button } from "#lib/components/ui/button";
	import { Input } from "#lib/components/ui/input";
	import { Label } from "#lib/components/ui/label";
	import * as Table from "#lib/components/ui/table";
	import { addSite, setVisibility, toggleWatch } from "#lib/remote";
	import type { PageProps } from "./$types";

	let { data }: PageProps = $props();

	const KINDS = ["site", "app", "mcp", "cli", "other"];
	const watched = $derived(new Set(data.watchlist));

	for (const remote of [addSite, setVisibility, toggleWatch]) {
		$effect(() => {
			const success =
				"success" in (remote.result ?? {})
					? remote.result?.success
					: undefined;
			if (success) toast.success(success);
		});
	}

	/** Percentage change against the 30 days before last month; null when there is no base. */
	function change(site: {
		visitors30: number;
		previous30: number;
	}): string | null {
		if (site.previous30 === 0) return null;
		const pct = Math.round(
			((site.visitors30 - site.previous30) / site.previous30) * 100,
		);
		return `${pct > 0 ? "+" : ""}${pct}%`;
	}

	function lastSeen(value: string | null): string {
		return value ? value.slice(0, 10) : "never";
	}
</script>

<svelte:head>
	<title>Kazoeru</title>
</svelte:head>

<div class="flex flex-wrap items-end justify-between gap-3">
	<div>
		<h1 class="text-2xl font-semibold tracking-tight">Properties</h1>
		<p class="mt-1 text-sm text-muted-foreground">
			Human visitors only. Bots are counted separately and shown to
			admins.
		</p>
	</div>
	{#if data.admin && data.sites.length > 0}
		<Badge variant="secondary">{data.sites.length} tracked</Badge>
	{/if}
</div>

{#if data.sites.length === 0}
	<div class="mt-8 rounded-xl border border-dashed p-10 text-center">
		<p class="text-sm font-medium">No properties yet.</p>
		<p class="mt-1 text-sm text-muted-foreground">
			{#if data.admin}
				Add one below, then send pageviews to <code>/collect</code> with
				that key.
			{:else}
				Nothing has been published yet. Check back later.
			{/if}
		</p>
	</div>
{:else}
	<div class="mt-6 overflow-hidden rounded-xl border">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					{#if data.user}
						<Table.Head class="w-10"></Table.Head>
					{/if}
					<Table.Head>Property</Table.Head>
					{#if data.admin}
						<Table.Head>Visibility</Table.Head>
					{/if}
					<Table.Head class="text-right">Visitors 7d</Table.Head>
					<Table.Head class="text-right">Visitors 30d</Table.Head>
					{#if data.admin}
						<Table.Head class="text-right"
							>vs previous 30d</Table.Head
						>
					{/if}
					<Table.Head class="text-right">Last seen</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each data.sites as site (site.key)}
					<Table.Row>
						{#if data.user}
							<Table.Cell>
								<form {...toggleWatch}>
									<input
										{...toggleWatch.fields.key.as(
											"hidden",
											site.key,
										)}
									/>
									<button
										type="submit"
										class="text-base leading-none text-muted-foreground hover:text-foreground"
										aria-label={watched.has(site.key)
											? `Unwatch ${site.name}`
											: `Watch ${site.name}`}
										title={watched.has(site.key)
											? "Unwatch"
											: "Watch"}
									>
										{watched.has(site.key) ? "★" : "☆"}
									</button>
								</form>
							</Table.Cell>
						{/if}
						<Table.Cell>
							<div class="flex items-center gap-2">
								<a
									class="font-medium underline-offset-4 hover:underline"
									href={resolve("/[site]", {
										site: site.key,
									})}
								>
									{site.name}
								</a>
								<Badge variant="outline">{site.kind}</Badge>
							</div>
						</Table.Cell>
						{#if data.admin}
							<Table.Cell>
								<form {...setVisibility}>
									<input
										{...setVisibility.fields.key.as(
											"hidden",
											site.key,
										)}
									/>
									<input
										{...setVisibility.fields.public.as(
											"hidden",
											!site.public,
										)}
									/>
									<button
										type="submit"
										class="text-xs whitespace-nowrap text-muted-foreground underline underline-offset-4 hover:text-foreground"
									>
										{site.public
											? "public · make private"
											: "private · make public"}
									</button>
								</form>
							</Table.Cell>
						{/if}
						<Table.Cell class="text-right tabular-nums"
							>{site.visitors7}</Table.Cell
						>
						<Table.Cell class="text-right tabular-nums"
							>{site.visitors30}</Table.Cell
						>
						{#if data.admin}
							<Table.Cell class="text-right tabular-nums">
								{@const delta = change(site)}
								{#if delta}
									<span
										class={delta.startsWith("-")
											? "text-destructive"
											: "text-emerald-600 dark:text-emerald-400"}
									>
										{delta}
									</span>
								{:else}
									<span class="text-muted-foreground">—</span>
								{/if}
							</Table.Cell>
						{/if}
						<Table.Cell
							class="text-right tabular-nums text-muted-foreground"
						>
							{lastSeen(site.lastSeen)}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
{/if}

{#if data.admin}
	<details
		class="mt-8 rounded-xl border bg-card p-4"
		open={data.sites.length === 0}
	>
		<summary class="cursor-pointer text-sm font-medium"
			>Add property</summary
		>

		<form {...addSite} class="mt-4 grid gap-4 sm:grid-cols-2">
			<div class="grid gap-2">
				<Label for="key">Key</Label>
				<Input
					id="key"
					placeholder="souk"
					{...addSite.fields.key.as("text")}
				/>
				<p class="text-xs text-muted-foreground">
					Lowercase letters, digits and dashes.
				</p>
				{#each addSite.fields.key.issues() ?? [] as issue}
					<p class="text-xs text-destructive">{issue.message}</p>
				{/each}
			</div>
			<div class="grid gap-2">
				<Label for="name">Name</Label>
				<Input
					id="name"
					placeholder="Souk"
					{...addSite.fields.name.as("text")}
				/>
				{#each addSite.fields.name.issues() ?? [] as issue}
					<p class="text-xs text-destructive">{issue.message}</p>
				{/each}
			</div>
			<div class="grid gap-2">
				<Label for="kind">Kind</Label>
				<select
					id="kind"
					{...addSite.fields.kind.as("select")}
					class="border-input h-9 rounded-md border bg-transparent px-2.5 text-sm"
				>
					{#each KINDS as kind (kind)}
						<option value={kind}>{kind}</option>
					{/each}
				</select>
			</div>
			<label class="flex items-center gap-2 self-end text-sm">
				<input {...addSite.fields.public.as("checkbox")} />
				Public (visible to everyone)
			</label>

			<div class="sm:col-span-2">
				<Button type="submit">Add property</Button>
			</div>
		</form>
	</details>
{/if}
