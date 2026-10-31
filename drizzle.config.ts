import { defineConfig } from 'drizzle-kit';

/**
 * Migrations run against Neon over HTTPS, same driver the Worker uses.
 * DATABASE_URL comes from the shell: `set -a; . ./.env; set +a`.
 */
export default defineConfig({
	schema: './src/schema.ts',
	out: './drizzle',
	dialect: 'postgresql',
	dbCredentials: {
		url: process.env.DATABASE_URL ?? '',
	},
});
