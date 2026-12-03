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
	import { signUp } from "#lib/remote";

	/**
	 * `signUp` redirects on success, so anything in `result` is a failure and is
	 * already rendered inline under the fields — only the success needs a toast.
	 */
	const enhance: Parameters<typeof signUp.enhance>[0] = async (form) => {
		try {
			await form.submit();
			if (!form.result?.message) toast.success("Account created.");
		} catch {
			toast.error("Could not reach the server. Try again.");
		}
	};
</script>

<svelte:head>
	<title>Create account · Kazoeru</title>
</svelte:head>

<div class="mx-auto mt-12 w-full max-w-sm">
	<Card>
		<CardHeader>
			<CardTitle><h1>Create account</h1></CardTitle>
			<CardDescription
				>Anyone can sign up. Admin rights come from the ADMIN_EMAILS
				list.</CardDescription
			>
		</CardHeader>
		<CardContent>
			<form {...signUp.enhance(enhance)} class="grid gap-4">
				<div class="grid gap-2">
					<Label for="name">Name</Label>
					<Input
						id="name"
						class="h-11"
						autocomplete="name"
						{...signUp.fields.name.as("text")}
					/>
					{#each signUp.fields.name.issues() ?? [] as issue, index (index)}
						<p class="text-xs text-destructive">{issue.message}</p>
					{/each}
				</div>
				<div class="grid gap-2">
					<Label for="email">Email</Label>
					<Input
						id="email"
						class="h-11"
						autocomplete="email"
						{...signUp.fields.email.as("email")}
					/>
					{#each signUp.fields.email.issues() ?? [] as issue, index (index)}
						<p class="text-xs text-destructive">{issue.message}</p>
					{/each}
				</div>
				<div class="grid gap-2">
					<Label for="password">Password</Label>
					<Input
						id="password"
						class="h-11"
						autocomplete="new-password"
						{...signUp.fields._password.as("password")}
					/>
					{#each signUp.fields._password.issues() ?? [] as issue, index (index)}
						<p class="text-xs text-destructive">{issue.message}</p>
					{/each}
				</div>

				{#if signUp.result?.message}
					<p class="text-sm text-destructive">
						{signUp.result.message}
					</p>
				{/if}

				<Button type="submit" class="h-11 w-full">Create account</Button>
			</form>

			<p class="mt-4 text-center text-sm text-muted-foreground">
				Already have an account?
				<a class="underline underline-offset-4" href={resolve("/login")}
					>Sign in</a
				>
			</p>
		</CardContent>
	</Card>
</div>
