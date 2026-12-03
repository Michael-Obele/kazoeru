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

async function collect(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: CORS });

  // Rejected on the declared length, before a single byte of the body is read.
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return new Response(null, { status: 413, headers: CORS });

  // The declared length is only a cheap first gate. The real cap is measured on the text.
  const read = readCollectBody(await request.text());
  if (!("ok" in read)) return new Response(null, { status: read.status, headers: CORS });

  const parsed = v.safeParse(CollectPayload, read.value);
  if (!parsed.success) return new Response(null, { status: 400, headers: CORS });
  const body = parsed.output;
  if (propsTooLarge(body.p)) return new Response(null, { status: 413, headers: CORS });

  const ip = request.headers.get("cf-connecting-ip") ?? "";
  // Dropped before any hashing or insert, so private visits leave no trace.
  if (isIgnored(ip, env.IGNORE_CIDRS)) return new Response(null, { status: 204, headers: CORS });

  // Unknown keys are dropped with no insert. A DB outage on a cold cache cannot be answered.
  known ??= createKnownSites(async () =>
    (await db(env).select({ key: sites.key }).from(sites)).map((row) => row.key),
  );
  let isKnown: boolean;
  try {
    isKnown = await known.has(body.k);
  } catch {
    return new Response(null, { status: 503, headers: CORS });
  }
  if (!isKnown) return new Response(null, { status: 204, headers: CORS });

  const userAgent = request.headers.get("user-agent") ?? "";
  const day = new Date().toISOString().slice(0, 10);
  const visitor = await shortHash(`${day}|${env.SALT}|${ip}|${userAgent}`);
  const session = await shortHash(`${Math.floor(Date.now() / SESSION_MS)}|${visitor}`);

  await db(env)
    .insert(events)
    .values({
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
