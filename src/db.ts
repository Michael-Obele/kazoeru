import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

export interface Env {
	/** Neon pooled connection string. Stored as a Worker secret. */
	DATABASE_URL: string;
	/** Salt for the day-rotating visitor hash. Stored as a Worker secret. */
	SALT: string;
	/** Bearer token the dashboard sends on read endpoints. Stored as a secret. */
	QUERY_TOKEN: string;
	/** Comma separated CIDRs that must never be counted. A plain var. */
	IGNORE_CIDRS?: string;
}

export const db = (env: Env) => drizzle(neon(env.DATABASE_URL), { schema });

/** SHA-256 as hex, truncated to 16 chars. Workers' WebCrypto, no dependency. */
export async function shortHash(input: string): Promise<string> {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
	return [...new Uint8Array(digest)]
		.map((b) => b.toString(16).padStart(2, '0'))
		.join('')
		.slice(0, 16);
}

/** IPv4 CIDR or exact address match. IPv6 is matched literally only. */
export function isIgnored(ip: string, ignoreCidrs: string | undefined): boolean {
	if (!ip || !ignoreCidrs) return false;
	for (const raw of ignoreCidrs.split(',')) {
		const rule = raw.trim();
		if (!rule) continue;
		if (!rule.includes('/')) {
			if (rule === ip) return true;
			continue;
		}
		const [network, bitsRaw] = rule.split('/');
		const bits = Number(bitsRaw);
		if (!Number.isInteger(bits) || bits < 0 || bits > 32) continue;
		const toInt = (value: string) =>
			value.split('.').reduce((acc, part) => (acc << 8) + Number(part || 0), 0) >>> 0;
		const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
		if ((toInt(ip) & mask) === (toInt(network) & mask)) return true;
	}
	return false;
}

export function isBot(userAgent: string, verifiedBot: string | null): boolean {
	if (verifiedBot === 'true') return true;
	return /bot|crawl|spider|slurp|preview|headless/i.test(userAgent);
}

export function deviceOf(userAgent: string): string {
	if (/tablet|ipad/i.test(userAgent)) return 'tablet';
	if (/mobile|android|iphone/i.test(userAgent)) return 'mobile';
	return 'desktop';
}
