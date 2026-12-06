import * as v from "valibot";
import { redirect } from "@sveltejs/kit";
import { form, getRequestEvent } from "$app/server";
import { APIError } from "better-auth/api";
import { auth } from "#lib/server/auth.ts";
import { isRateLimited } from "#lib/server/rate-limit.ts";

const email = v.pipe(
  v.string(),
  v.trim(),
  v.nonEmpty("Email is required."),
  v.email("Enter a valid email."),
);
const password = v.pipe(v.string(), v.nonEmpty("Password is required."));

export const signIn = form(
  v.object({ email, _password: password }),
  async ({ email, _password }) => {
    const event = getRequestEvent();
    if (isRateLimited(`signin:${event.getClientAddress()}:${email.toLowerCase()}`)) {
      return { message: "Too many attempts, try again in a minute." };
    }

    try {
      await auth.api.signInEmail({ body: { email, password: _password } });
    } catch (error) {
      if (error instanceof APIError) return { message: error.message || "Sign in failed." };
      return { message: "Unexpected error." };
    }

    redirect(303, "/dashboard");
  },
);

export const signUp = form(
  v.object({
    name: v.pipe(v.string(), v.trim(), v.nonEmpty("Name is required.")),
    email,
    _password: password,
  }),
  async ({ name, email, _password }) => {
    const event = getRequestEvent();
    if (isRateLimited(`signup:${event.getClientAddress()}:${email.toLowerCase()}`)) {
      return { message: "Too many attempts, try again in a minute." };
    }

    try {
      await auth.api.signUpEmail({ body: { email, password: _password, name } });
    } catch (error) {
      if (error instanceof APIError) return { message: error.message || "Sign up failed." };
      return { message: "Unexpected error." };
    }

    // Sign-up signs the user in, so go straight to the dashboard.
    redirect(303, "/dashboard");
  },
);

export const signOut = form(async () => {
  await auth.api.signOut({ headers: getRequestEvent().request.headers });
  redirect(303, "/");
});
