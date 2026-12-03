<script lang="ts">
	import { toast } from "svelte-sonner";
	import ChevronRightIcon from "@lucide/svelte/icons/chevron-right";
	import { Button } from "#lib/components/ui/button";
	import { Checkbox } from "#lib/components/ui/checkbox";
	import { Input } from "#lib/components/ui/input";
	import { Label } from "#lib/components/ui/label";
	import * as Select from "#lib/components/ui/select";
	import { addSite } from "#lib/remote";

	let { open }: { open: boolean } = $props();

	const KINDS = ["site", "app", "mcp", "cli", "other"] as const;
	const KIND_ITEMS = KINDS.map((kind) => ({ value: kind, label: kind }));

	// The form's own state is the source of truth, so a successful submit resets
	// the Select and Checkbox along with the native inputs.
	const kindField = addSite.fields.kind.as("select", "site");
	const publicField = addSite.fields.public.as("checkbox");
	const kind = $derived(kindField.value || "site");
	const isPublic = $derived(publicField.checked === true);

	/** bits-ui hands back a plain string; every option comes from `KINDS`, so narrow it back. */
	function setKind(value: string) {
		addSite.fields.kind.set(value as (typeof KINDS)[number]);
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
			<Input id="key" placeholder="souk" {...addSite.fields.key.as("text")} />
			<p class="text-xs text-muted-foreground">
				Lowercase letters, digits and dashes.
			</p>
			{#each addSite.fields.key.issues() ?? [] as issue, index (index)}
				<p class="text-xs text-destructive">{issue.message}</p>
			{/each}
		</div>
		<div class="flex flex-col gap-2">
			<Label for="name">Name</Label>
			<Input id="name" placeholder="Souk" {...addSite.fields.name.as("text")} />
			{#each addSite.fields.name.issues() ?? [] as issue, index (index)}
				<p class="text-xs text-destructive">{issue.message}</p>
			{/each}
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
						class="w-48"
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

			<div class="flex h-9 items-center gap-2">
				<Checkbox
					id="public"
					name={publicField.name}
					aria-invalid={publicField["aria-invalid"]}
					checked={isPublic}
					onCheckedChange={(checked) => addSite.fields.public.set(checked)}
				/>
				<Label for="public" class="font-normal">
					Public (visible to everyone)
				</Label>
			</div>
		</div>

		<div>
			<Button type="submit">Add property</Button>
		</div>
	</form>
</details>
