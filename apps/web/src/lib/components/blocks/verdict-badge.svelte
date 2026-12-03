<script lang="ts">
	import ActivityIcon from "@lucide/svelte/icons/activity";
	import CircleDashedIcon from "@lucide/svelte/icons/circle-dashed";
	import MoonIcon from "@lucide/svelte/icons/moon";
	import SkullIcon from "@lucide/svelte/icons/skull";
	import TrendingDownIcon from "@lucide/svelte/icons/trending-down";
	import TrendingUpIcon from "@lucide/svelte/icons/trending-up";
	import { Badge, type BadgeVariant } from "#lib/components/ui/badge";
	import * as Tooltip from "#lib/components/ui/tooltip";
	import { VERDICT_HINT, VERDICT_LABEL, type Verdict } from "#lib/verdict";

	let { verdict }: { verdict: Verdict } = $props();

	const ICONS = {
		never: CircleDashedIcon,
		dead: SkullIcon,
		quiet: MoonIcon,
		active: ActivityIcon,
		growing: TrendingUpIcon,
		shrinking: TrendingDownIcon,
	} satisfies Record<Verdict, typeof ActivityIcon>;

	const VARIANTS: Record<Verdict, BadgeVariant> = {
		never: "outline",
		dead: "destructive",
		quiet: "outline",
		active: "secondary",
		growing: "secondary",
		shrinking: "destructive",
	};

	const Icon = $derived(ICONS[verdict]);
</script>

<Tooltip.Provider>
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<Badge {...props} variant={VARIANTS[verdict]}>
					<Icon class="size-3.5" aria-hidden="true" />
					{VERDICT_LABEL[verdict]}
					<span class="sr-only">: {VERDICT_HINT[verdict]}</span>
				</Badge>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content>{VERDICT_HINT[verdict]}</Tooltip.Content>
	</Tooltip.Root>
</Tooltip.Provider>
