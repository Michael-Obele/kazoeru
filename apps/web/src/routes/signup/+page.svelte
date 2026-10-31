<script lang="ts">
	import { resolve } from "$app/paths";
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
</script>

<svelte:head>
	<title>Create account · Kazoeru</title>
</svelte:head>

<div class="mx-auto mt-12 w-full max-w-sm">
	<Card>
		<CardHeader>
			<CardTitle>Create account</CardTitle>
			<CardDescription
				>Anyone can sign up. Admin rights come from the ADMIN_EMAILS
				list.</CardDescription
			>
		</CardHeader>
		<CardContent>
			<form {...signUp} class="grid gap-4">
				<div class="grid gap-2">
					<Label for="name">Name</Label>
					<Input
						id="name"
						autocomplete="name"
						{...signUp.fields.name.as("text")}
					/>
					{#each signUp.fields.name.issues() ?? [] as issue}
						<p class="text-xs text-destructive">{issue.message}</p>
					{/each}
				</div>
				<div class="grid gap-2">
					<Label for="email">Email</Label>
					<Input
						id="email"
						autocomplete="email"
						{...signUp.fields.email.as("email")}
					/>
					{#each signUp.fields.email.issues() ?? [] as issue}
						<p class="text-xs text-destructive">{issue.message}</p>
					{/each}
				</div>
				<div class="grid gap-2">
					<Label for="password">Password</Label>
					<Input
						id="password"
						autocomplete="new-password"
						{...signUp.fields._password.as("password")}
					/>
					{#each signUp.fields._password.issues() ?? [] as issue}
						<p class="text-xs text-destructive">{issue.message}</p>
					{/each}
				</div>

				{#if signUp.result?.message}
					<p class="text-sm text-destructive">
						{signUp.result.message}
					</p>
				{/if}

				<Button type="submit" class="w-full">Create account</Button>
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
