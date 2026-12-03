<script lang="ts">
	import { resolve } from "$app/paths";
	import { toast } from "svelte-sonner";
	import { Button } from "#lib/components/ui/button";
	import {
		Card,
		CardContent,
		CardDescription,
		CardHeader,
		CardTitle,
	} from "#lib/components/ui/card";
	import { Input } from "#lib/components/ui/input";
	import { Label } from "#lib/components/ui/label";
	import { signIn } from "#lib/remote";

	/**
	 * `signIn` redirects on success, so anything in `result` is a failure and is
	 * already rendered inline under the fields — only the success needs a toast.
	 */
	const enhance: Parameters<typeof signIn.enhance>[0] = async (form) => {
		try {
			await form.submit();
			if (!form.result?.message) toast.success("Signed in.");
		} catch {
			toast.error("Could not reach the server. Try again.");
		}
	};
</script>

<svelte:head>
	<title>Sign in · Kazoeru</title>
</svelte:head>

<div class="mx-auto mt-12 w-full max-w-sm">
	<Card>
		<CardHeader>
			<CardTitle><h1>Sign in</h1></CardTitle>
			<CardDescription
				>Your account decides what this dashboard shows you.</CardDescription
			>
		</CardHeader>
		<CardContent>
			<form {...signIn.enhance(enhance)} class="grid gap-4">
				<div class="grid gap-2">
					<Label for="email">Email</Label>
					<Input
						id="email"
						class="h-11"
						autocomplete="email"
						{...signIn.fields.email.as("email")}
					/>
					{#each signIn.fields.email.issues() ?? [] as issue, index (index)}
						<p class="text-xs text-destructive">{issue.message}</p>
					{/each}
				</div>
				<div class="grid gap-2">
					<Label for="password">Password</Label>
					<Input
						id="password"
						class="h-11"
						autocomplete="current-password"
						{...signIn.fields._password.as("password")}
					/>
					{#each signIn.fields._password.issues() ?? [] as issue, index (index)}
						<p class="text-xs text-destructive">{issue.message}</p>
					{/each}
				</div>

				{#if signIn.result?.message}
					<p class="text-sm text-destructive">
						{signIn.result.message}
					</p>
				{/if}

				<Button type="submit" class="h-11 w-full">Sign in</Button>
			</form>

			<p class="mt-4 text-center text-sm text-muted-foreground">
				No account yet?
				<a
					class="underline underline-offset-4"
					href={resolve("/signup")}>Create one</a
				>
			</p>
		</CardContent>
	</Card>
</div>
