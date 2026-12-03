import * as v from "valibot";
import { CollectPayload, MAX_REFERRER, propsTooLarge, SESSION_MS } from "@kazoeru/shared/contract";
import { events, sites } from "@kazoeru/shared/schema";
import {
  createKnownSites,
  db,
  deviceOf,
  isBot,
  isIgnored,
  MAX_BODY_BYTES,
  readBoundedBody,
  readCollectBody,
  shortHash,
  type Env,
} from "./db";
import { TRACKER_SCRIPT } from "./tracker";

/** Built on the first collect, then reused. Keys are re-read from Neon at most once a minute. */
let known: ReturnType<typeof createKnownSites> | undefined;

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "content-type",
  "access-control-allow-methods": "POST,GET,OPTIONS",
};

/** What `collect` needs from the outside world. Tests pass fakes; the Worker uses `defaultDeps`. */
export interface CollectDeps {
  known: { has(key: string): Promise<boolean> };
  insert(row: typeof events.$inferInsert): Promise<void>;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") return new Response(null, { headers: CORS });
    if (url.pathname === "/collect") return collect(request, env);
    if (url.pathname === "/kazo.js") return tracker();
    if (url.pathname === "/health") return json({ ok: true });
    return json({ error: "not_found" }, 404);
  },

  /**
   * Nothing here is required for correctness of the collect path, and Phase 1
   * has no rollup job. Kept as a seat for the nightly rollup in Phase 3.
   */
  async scheduled(): Promise<void> {
    return;
  },
} satisfies ExportedHandler<Env>;

/** The Worker's real dependencies: the shared known-sites cache and a drizzle insert. */
function defaultDeps(env: Env): CollectDeps {
  known ??= createKnownSites(async () =>
    (await db(env).select({ key: sites.key }).from(sites)).map((row) => row.key),
  );
  return {
    known,
    insert: async (row) => {
      await db(env).insert(events).values(row);
    },
  };
}

export function collect(request: Request, env: Env, deps?: CollectDeps): Promise<Response> {
  return collectWith(request, env, () => deps ?? defaultDeps(env));
}

/**
 * `collect` with the dependency factory run inside the try, so a throw there still answers
 * with CORS headers. Exported so a test can make that factory fail.
 */
export async function collectWith(
  request: Request,
  env: Env,
  makeDeps: () => CollectDeps,
): Promise<Response> {
  try {
    const deps = makeDeps();
    if (request.method !== "POST") return new Response(null, { status: 405, headers: CORS });

    // A declared length must be digits. A present but malformed one is a client error.
    const declaredLength = request.headers.get("content-length");
    if (declaredLength !== null) {
      if (!/^\d+$/.test(declaredLength)) return new Response(null, { status: 400, headers: CORS });
      // Rejected on the declared length, before a single byte of the body is read.
      if (Number(declaredLength) > MAX_BODY_BYTES) {
        return new Response(null, { status: 413, headers: CORS });
      }
    }

    // The declared length is only a cheap first gate. A chunked body is capped as it streams in.
    const bounded = await readBoundedBody(request, MAX_BODY_BYTES);
    if (!bounded.ok) return new Response(null, { status: bounded.status, headers: CORS });

    const read = readCollectBody(bounded.text);
    if (!read.ok) return new Response(null, { status: read.status, headers: CORS });

    const parsed = v.safeParse(CollectPayload, read.value);
    if (!parsed.success) return new Response(null, { status: 400, headers: CORS });
    const body = parsed.output;
    if (propsTooLarge(body.p)) return new Response(null, { status: 413, headers: CORS });

    const ip = request.headers.get("cf-connecting-ip") ?? "";
    // Dropped before any hashing or insert, so private visits leave no trace.
    if (isIgnored(ip, env.IGNORE_CIDRS)) return new Response(null, { status: 204, headers: CORS });

    // Unknown keys are dropped with no insert. A DB outage on a cold cache cannot be answered.
    let isKnown: boolean;
    try {
      isKnown = await deps.known.has(body.k);
    } catch (error) {
      console.error("site lookup failed", errorSummary(error));
      return new Response(null, { status: 503, headers: CORS });
    }
    if (!isKnown) return new Response(null, { status: 204, headers: CORS });

    const userAgent = request.headers.get("user-agent") ?? "";
    const day = new Date().toISOString().slice(0, 10);
    const visitor = await shortHash(`${day}|${env.SALT}|${ip}|${userAgent}`);
    const session = await shortHash(`${Math.floor(Date.now() / SESSION_MS)}|${visitor}`);

    await deps.insert({
      site: body.k,
      kind: body.t,
      name: body.n,
      referrer: body.r ? body.r.slice(0, MAX_REFERRER) : null,
      country: request.headers.get("cf-ipcountry") ?? null,
      device: deviceOf(userAgent),
      isBot: isBot(userAgent, request.headers.get("cf-verified-bot")),
      visitor,
      session,
      props: body.p ?? null,
    });

    return new Response(null, { status: 204, headers: CORS });
  } catch (error) {
    // Any error that escapes the steps above still answers with CORS, so the browser shows the 500.
    // Drizzle error messages carry the SQL and its bound values, so only a safe summary is logged.
    console.error("collect failed", errorSummary(error));
    return new Response(null, { status: 500, headers: CORS });
  }
}

/** The error class and a string `code`, never the message or cause. */
export function errorSummary(error: unknown): { name: string; code?: string } {
  const name = error instanceof Error ? error.name : "unknown";
  const code =
    typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
  return typeof code === "string" ? { name, code } : { name };
}

function tracker(): Response {
  return new Response(TRACKER_SCRIPT, {
    headers: {
      "content-type": "application/javascript; charset=utf-8",
      "cache-control": "public, max-age=600",
      ...CORS,
    },
  });
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...CORS },
  });
}
