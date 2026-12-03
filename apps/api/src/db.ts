import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "@kazoeru/shared/schema";

export interface Env {
  /** Neon pooled connection string. Stored as a Worker secret. */
  DATABASE_URL: string;
  /** Salt for the day-rotating visitor hash. Stored as a Worker secret. */
  SALT: string;
  /** Comma separated CIDRs that must never be counted. A plain var. */
  IGNORE_CIDRS?: string;
}

export const db = (env: Env) => drizzle(neon(env.DATABASE_URL), { schema });

/** A collect body is a few hundred bytes, so 16 KB is already generous. Counted in UTF-8 bytes. */
export const MAX_BODY_BYTES = 16 * 1024;

/** A failed site load waits this long before the next attempt, so an outage cannot hammer Neon. */
export const RETRY_BACKOFF_MS = 5_000;

/** A site load that takes longer than this counts as a failure. */
export const LOAD_TIMEOUT_MS = 2_000;

/**
 * Reads a request body as text, failing once it passes `maxBytes`. The count runs on the bytes
 * as they arrive, so a chunked body with no content-length never buffers past the cap.
 */
export async function readBoundedBody(
  request: Request,
  maxBytes: number,
): Promise<{ ok: true; text: string } | { ok: false; status: 400 | 413 }> {
  if (!request.body) return { ok: false, status: 400 };
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, status: 413 };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, status: 400 };
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, text: new TextDecoder().decode(bytes) };
}

/** Parses a collect body. Invalid JSON is 400. The size cap is enforced by `readBoundedBody`. */
export function readCollectBody(
  text: string,
): { ok: true; value: unknown } | { ok: false; status: 400 } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, status: 400 };
  }
}

/**
 * The set of site keys that may take events, cached for `ttlMs`. A failed reload serves the
 * stale set when one exists, and waits `RETRY_BACKOFF_MS` before it tries the load again. A load
 * that runs past `timeoutMs` counts as a failure.
 */
export function createKnownSites(
  load: () => Promise<string[]>,
  ttlMs = 60_000,
  now: () => number = Date.now,
  timeoutMs = LOAD_TIMEOUT_MS,
  backoffMs = RETRY_BACKOFF_MS,
) {
  let keys: Set<string> | null = null;
  let loadedAt = 0;
  let retryAt = 0;
  /** The raw load, set while `load` has not settled. A caller's timeout never clears it. */
  let pending: Promise<Set<string>> | null = null;

  /** Starts the raw load. A synchronous throw from `load` becomes a rejection. */
  function startLoad(): Promise<Set<string>> {
    const settled = Promise.resolve()
      .then(load)
      .then(
        (list) => {
          keys = new Set(list);
          loadedAt = now();
          retryAt = 0;
          return keys;
        },
        (error: unknown) => {
          retryAt = now() + backoffMs;
          throw error;
        },
      )
      .finally(() => {
        pending = null;
      });
    // A caller that timed out never reads this promise. The no-op handler keeps it from
    // surfacing as an unhandled rejection.
    settled.catch(() => undefined);
    pending = settled;
    return settled;
  }

  /** Waits for `promise` or rejects with a timeout error. The promise itself keeps running. */
  function waitFor(promise: Promise<Set<string>>): Promise<Set<string>> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("site load timed out")), timeoutMs);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
  }

  async function get(): Promise<Set<string>> {
    if (keys && now() - loadedAt < ttlMs) return keys;
    // Reuse a pending load. Otherwise start one, unless the backoff window is still open.
    const raw = pending ?? (now() < retryAt ? null : startLoad());
    if (!raw) {
      if (keys) return keys;
      throw new Error("site load is backing off");
    }
    try {
      return await waitFor(raw);
    } catch (error) {
      if (keys) return keys;
      throw error;
    }
  }

  return { has: async (key: string) => (await get()).has(key) };
}

/** SHA-256 as hex, truncated to 16 chars. Workers' WebCrypto, no dependency. */
export async function shortHash(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 16);
}

/** 4 bytes for IPv4, 16 for IPv6, null when the text is not a usable address. */
function parseIp(text: string): number[] | null {
  const value = text.trim();
  const bytes = value.includes(":") ? parseIpv6(value) : parseIpv4(value);
  if (bytes?.length !== 16) return bytes;
  // ::ffff:a.b.c.d is an IPv4 address in disguise, so IPv4 rules must still reach it.
  const mapped =
    bytes.slice(0, 10).every((byte) => byte === 0) && bytes[10] === 0xff && bytes[11] === 0xff;
  return mapped ? bytes.slice(12) : bytes;
}

function parseIpv4(text: string): number[] | null {
  const parts = text.split(".");
  if (parts.length !== 4) return null;

  const bytes: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const byte = Number(part);
    if (byte > 255) return null;
    bytes.push(byte);
  }
  return bytes;
}

function parseGroups(part: string): number[] | null {
  if (part.length === 0) return [];

  const bytes: number[] = [];
  const groups = part.split(":");

  for (let index = 0; index < groups.length; index++) {
    const group = groups[index];
    // The last group may be a dotted quad, which is the trailing 32 bits spelled as IPv4.
    if (index === groups.length - 1 && group.includes(".")) {
      const quad = parseIpv4(group);
      if (!quad) return null;
      bytes.push(...quad);
      continue;
    }
    if (!/^[0-9a-f]{1,4}$/i.test(group)) return null;
    const word = Number.parseInt(group, 16);
    bytes.push(word >> 8, word & 0xff);
  }

  return bytes;
}

function parseIpv6(text: string): number[] | null {
  const halves = text.split("::");
  if (halves.length > 2) return null;

  const head = parseGroups(halves[0]);
  if (!head) return null;
  // No `::` means the address is already written out in full.
  if (halves.length === 1) return head.length === 16 ? head : null;

  const tail = parseGroups(halves[1]);
  if (!tail) return null;

  const missing = 16 - head.length - tail.length;
  if (missing < 0) return null;
  return [...head, ...Array.from({ length: missing }, () => 0), ...tail];
}

/** True when the address sits inside the rule. A malformed rule or address never matches. */
function matchesCidr(ip: string, rule: string): boolean {
  const slash = rule.lastIndexOf("/");
  if (slash <= 0) return false;

  const bits = Number(rule.slice(slash + 1));
  const network = parseIp(rule.slice(0, slash));
  const address = parseIp(ip);
  // Families are never compared: an IPv6 rule cannot describe an IPv4 caller, or the reverse.
  if (!network || !address || network.length !== address.length) return false;
  if (!Number.isInteger(bits) || bits < 0 || bits > address.length * 8) return false;

  for (let bit = 0; bit < bits; bit++) {
    const mask = 0x80 >> (bit & 7);
    if ((address[bit >> 3] & mask) !== (network[bit >> 3] & mask)) return false;
  }
  return true;
}

/** IPv4 or IPv6 CIDR, or an exact address. A rule that will not parse can never widen the list. */
export function isIgnored(ip: string, ignoreCidrs: string | undefined): boolean {
  if (!ip || !ignoreCidrs) return false;
  for (const raw of ignoreCidrs.split(",")) {
    const rule = raw.trim();
    if (!rule) continue;
    if (!rule.includes("/")) {
      if (rule === ip) return true;
      continue;
    }
    if (matchesCidr(ip, rule)) return true;
  }
  return false;
}

export function isBot(userAgent: string, verifiedBot: string | null): boolean {
  if (verifiedBot === "true") return true;
  return /bot|crawl|spider|slurp|preview|headless/i.test(userAgent);
}

export function deviceOf(userAgent: string): string {
  if (/tablet|ipad/i.test(userAgent)) return "tablet";
  if (/mobile|android|iphone/i.test(userAgent)) return "mobile";
  return "desktop";
}
