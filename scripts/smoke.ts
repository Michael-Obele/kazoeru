// The runtime global, typed locally so the check needs no Node or Bun type package.
declare const process: { argv: string[]; exit(code: number): never };
export {};

// Five-call check of a running Worker: health, ingest, validation, body limit, tracker.
// Usage: bun scripts/smoke.ts [url]   (default http://127.0.0.1:8787)

const base = (process.argv[2] ?? "http://127.0.0.1:8787").replace(/\/+$/, "");
const TIMEOUT_MS = 5000;
/** Larger than MAX_BODY_BYTES in apps/api/src/index.ts (16 KB), so the Worker must answer 413. */
const OVERSIZE_BYTES = 20 * 1024;
let failed = false;

function report(label: string, ok: boolean, detail: string): void {
  if (!ok) failed = true;
  console.log(`${ok ? "PASS" : "FAIL"} ${label}: ${detail}`);
}

async function check(label: string, run: () => Promise<string>): Promise<void> {
  try {
    const detail = await run();
    report(label, true, detail);
  } catch (error) {
    report(label, false, error instanceof Error ? error.message : String(error));
  }
}

function expectStatus(actual: number, expected: number): void {
  if (actual !== expected) throw new Error(`expected ${expected}, got ${actual}`);
}

/** fetch with a hard timeout, so a hung Worker fails the check instead of stalling the run. */
function call(url: string, init?: RequestInit): Promise<Response> {
  return fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
}

await check("GET /health", async () => {
  const res = await call(`${base}/health`);
  expectStatus(res.status, 200);
  const body = (await res.json()) as { ok?: unknown };
  if (body.ok !== true) throw new Error(`body ${JSON.stringify(body)}`);
  return `200 ${JSON.stringify(body)}`;
});

// "smoke-test" is not a row in the sites table, so the Worker drops it with a 204 and writes nothing.
// A real row needs a real key, which a smoke run cannot create without touching the database.
await check("POST /collect unknown key", async () => {
  const res = await call(`${base}/collect`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ k: "smoke-test", t: "event", n: "smoke" }),
  });
  await res.body?.cancel();
  expectStatus(res.status, 204);
  return "204 (key unknown, dropped without a write)";
});

await check("POST /collect empty body", async () => {
  const res = await call(`${base}/collect`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  await res.body?.cancel();
  expectStatus(res.status, 400);
  return "400";
});

await check("POST /collect oversize", async () => {
  const body = JSON.stringify({ k: "smoke-test", t: "event", n: "x".repeat(OVERSIZE_BYTES) });
  const res = await call(`${base}/collect`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "content-length": String(new TextEncoder().encode(body).byteLength),
    },
    body,
  });
  await res.body?.cancel();
  expectStatus(res.status, 413);
  return "413";
});

await check("GET /kazo.js", async () => {
  const res = await call(`${base}/kazo.js`);
  await res.body?.cancel();
  expectStatus(res.status, 200);
  const type = res.headers.get("content-type") ?? "";
  if (!type.startsWith("application/javascript")) throw new Error(`content-type ${type}`);
  return `200 ${type}`;
});

if (failed) {
  console.log("smoke: FAILED");
  process.exit(1);
}
console.log("smoke: all checks passed");
