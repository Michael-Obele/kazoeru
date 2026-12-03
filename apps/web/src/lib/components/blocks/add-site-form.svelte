<script lang="ts">
	import { toast } from "svelte-sonner";
	import ChevronRightIcon from "@lucide/svelte/icons/chevron-right";
	import { Button } from "#lib/components/ui/button";
	import { Checkbox } from "#lib/components/ui/checkbox";
	import { Input } from "#lib/components/ui/input";
	import { Label } from "#lib/components/ui/label";
	import * as Select from "#lib/components/ui/select";
	import { SITE_KINDS } from "#lib/portfolio";
	import { addSite } from "#lib/remote";
	import type { SiteKind } from "@kazoeru/shared/contract";

	let { open }: { open: boolean } = $props();

	const KIND_ITEMS = SITE_KINDS.map((kind) => ({ value: kind, label: kind }));

	// The form's own state is the source of truth, so a successful submit resets
	// the Select and Checkbox along with the native inputs.
	const kindField = addSite.fields.kind.as("select", "site");
	const publicField = addSite.fields.public.as("checkbox");
	const kind = $derived(kindField.value || "site");
	const isPublic = $derived(publicField.checked === true);
	const keyIssues = $derived(addSite.fields.key.issues() ?? []);
	const nameIssues = $derived(addSite.fields.name.issues() ?? []);

	/** bits-ui hands back a plain string; every option comes from `SITE_KINDS`, so narrow it back. */
	function setKind(value: string) {
		addSite.fields.kind.set(value as SiteKind);
	}

	$effect(() => {
		const success = addSite.result?.success;
		if (success) toast.success(success);
	});
</script>

<details class="group mt-8 rounded-xl border bg-card p-4" {open}>
	<summary class="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
		<ChevronRightIcon class="size-4 transition-transform group-open:rotate-90" aria-hidden="true" />
		Add property
	</summary>

	<form {...addSite} class="mt-4 flex flex-col gap-4">
		<div class="flex flex-col gap-2">
			<Label for="key">Key</Label>
			<Input
				id="key"
				class="h-11"
				placeholder="souk"
				{...addSite.fields.key.as("text")}
				aria-describedby={keyIssues.length > 0 ? "key-help key-error" : "key-help"}
			/>
			<p id="key-help" class="text-xs text-muted-foreground">
				Lowercase letters, digits and dashes.
			</p>
			{#if keyIssues.length > 0}
				<div id="key-error" class="flex flex-col gap-2">
					{#each keyIssues as issue, index (index)}
						<p class="text-xs text-destructive">{issue.message}</p>
					{/each}
				</div>
			{/if}
		</div>
		<div class="flex flex-col gap-2">
			<Label for="name">Name</Label>
			<Input
				id="name"
				class="h-11"
				placeholder="Souk"
				{...addSite.fields.name.as("text")}
				aria-describedby={nameIssues.length > 0 ? "name-error" : undefined}
			/>
			{#if nameIssues.length > 0}
				<div id="name-error" class="flex flex-col gap-2">
					{#each nameIssues as issue, index (index)}
						<p class="text-xs text-destructive">{issue.message}</p>
					{/each}
				</div>
			{/if}
		</div>
		<div class="flex flex-wrap items-end gap-x-6 gap-y-3">
			<div class="flex flex-col gap-2">
				<Label for="kind">Kind</Label>
				<Select.Root
					type="single"
					name={kindField.name}
					items={KIND_ITEMS}
					value={kind}
					onValueChange={setKind}
				>
					<Select.Trigger
						id="kind"
						class="h-11 w-48 data-[size=default]:h-11"
						aria-invalid={kindField["aria-invalid"]}
					>
						<Select.Value placeholder="Select a kind" />
					</Select.Trigger>
					<Select.Content>
						{#each KIND_ITEMS as item (item.value)}
							<Select.Item value={item.value} label={item.label}>
								{item.label}
							</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>

			<div class="flex min-h-11 items-center gap-2">
				<Checkbox
					id="public"
					name={publicField.name}
					aria-invalid={publicField["aria-invalid"]}
					checked={isPublic}
					onCheckedChange={(checked) => addSite.fields.public.set(checked)}
				/>
				<Label for="public" class="flex min-h-11 flex-1 items-center font-normal">
					Public (visible to everyone)
				</Label>
			</div>
		</div>

		<div>
			<Button type="submit" class="h-11">Add property</Button>
		</div>
	</form>
</details>
