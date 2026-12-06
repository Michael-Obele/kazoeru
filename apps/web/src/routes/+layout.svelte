<script lang="ts">
	import "./layout.css";
	import favicon from "#lib/assets/favicon.svg";
	import { browser, dev } from "$app/env";
	import { resolve } from "$app/paths";
	import { ModeWatcher, toggleMode } from "mode-watcher";
	import { Agentation } from "sv-agentation";
	import MoonIcon from "@lucide/svelte/icons/moon";
	import SunIcon from "@lucide/svelte/icons/sun";
	import { toast } from "svelte-sonner";
	import { Button } from "#lib/components/ui/button";
	import { Toaster } from "#lib/components/ui/sonner";
	import { signOut } from "#lib/remote";
	import type { LayoutProps } from "./$types";

	let { data, children }: LayoutProps = $props();

	/** `signOut` redirects, so the toast only fires once that navigation finishes. */
	const enhanceSignOut: Parameters<typeof signOut.enhance>[0] = async (
		form,
	) => {
		try {
			await form.submit();
			toast.success("Signed out.");
		} catch {
			toast.error("Could not sign out. Try again.");
		}
	};
</script>

<ModeWatcher />
<!--
	72px keeps the stack clear of the 64px sticky header. No `richColors`: its
	tinted backgrounds drop body-text contrast to ~4.3:1 in light mode, and the
	popover tokens the sonner wrapper already sets stay above AAA in both modes.
-->
<Toaster position="top-center" offset={72} closeButton />

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<a
	href="#main"
	class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-md focus:bg-background focus:px-4 focus:text-sm focus:font-medium focus:text-foreground focus:ring-2 focus:ring-ring focus:outline-none"
	>Skip to content</a
>

<header class="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
	<nav
		aria-label="Main"
		class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 text-sm"
	>
		<a
			href={resolve("/")}
			class="flex min-h-11 items-center gap-2 font-semibold tracking-tight"
		>
			<span
				class="grid size-6 place-items-center rounded-md bg-primary text-[11px] font-bold text-primary-foreground"
			>
				K
			</span>
			Kazoeru
		</a>

		<div class="flex items-center gap-2">
			<Button
				variant="ghost"
				size="icon-sm"
				class="relative size-11"
				onclick={toggleMode}
				aria-label="Toggle theme"
			>
				<SunIcon
					class="size-4 scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90"
				/>
				<MoonIcon
					class="absolute size-4 scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0"
				/>
			</Button>

			{#if data.user}
				<Button
					variant="ghost"
					href={resolve("/dashboard")}
					size="sm"
					class="min-h-11"
				>
					Dashboard
				</Button>
				<span class="hidden text-muted-foreground sm:inline"
					>{data.user.email}</span
				>
				<form {...signOut.enhance(enhanceSignOut)}>
					<Button type="submit" variant="outline" size="sm" class="min-h-11"
						>Sign out</Button
					>
				</form>
			{:else}
				<Button href={resolve("/login")} size="sm" class="min-h-11">Sign in</Button>
			{/if}
		</div>
	</nav>
</header>

<main
	id="main"
	tabindex="-1"
	class="mx-auto w-full max-w-6xl flex-1 px-4 py-10 focus:outline-none"
>
	{@render children()}
</main>

<footer class="border-t">
	<p class="mx-auto max-w-6xl px-4 py-6 text-xs text-muted-foreground">
		Kazoeru · counts people, not bots
	</p>
</footer>

{#if browser && dev}
	<Agentation
		toolbarPosition="bottom-right"
		outputMode="forensic"
		pauseAnimations
		clearOnCopy
	/>
{/if}
