import { defineEnvVars } from "@sveltejs/kit/env";

export const variables = defineEnvVars({
  DATABASE_URL: { description: "The database connection string." },
  ORIGIN: {
    description: "The app origin (base URL), e.g. `http://localhost:5173`.",
  },
  BETTER_AUTH_SECRET: {
    description:
      "Secret used to sign tokens. For production use 32 characters generated with high entropy. See [Better Auth installation](https://www.better-auth.com/docs/installation).",
  },
  // Optional: with no admins configured, nothing but public data is visible.
  ADMIN_EMAILS: {
    description: "Comma separated emails that get the admin role.",
    schema: (value) => value ?? "",
  },
});
