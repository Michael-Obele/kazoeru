import { describe, expect, spyOn, test } from "bun:test";
import type { events } from "@kazoeru/shared/schema";
import { collect, collectWith, type CollectDeps } from "./index";

type Row = typeof events.$inferInsert;

const URL = "https://api.test/collect";
const env = { DATABASE_URL: "postgres://unused", SALT: "salt", IGNORE_CIDRS: "" };
const CORS_ORIGIN = "access-control-allow-origin";

/** Fake deps: a fixed key list, a `has` that can be made to throw, and an insert that records rows. */
function fakeDeps(options: { keys?: string[]; hasThrows?: boolean; insertThrows?: boolean } = {}) {
  const inserts: Row[] = [];
  let hasCalls = 0;
  const deps: CollectDeps = {
    known: {
      has: async (key: string) => {
        hasCalls++;
        if (options.hasThrows) throw new Error("db down");
        return (options.keys ?? ["souk"]).includes(key);
      },
    },
    insert: async (row: Row) => {
      if (options.insertThrows) throw new Error("insert failed");
      inserts.push(row);
    },
  };
  return { deps, inserts, hasCalls: () => hasCalls };
}

function jsonPost(body: string): Request {
  return new Request(URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
}

const knownBody = JSON.stringify({ k: "souk", t: "event", n: "/pricing" });

describe("collect", () => {
  test("an unknown key returns 204 and inserts nothing", async () => {
    const { deps, inserts } = fakeDeps();
    const res = await collect(jsonPost(JSON.stringify({ k: "ghost", n: "/" })), env, deps);

    expect(res.status).toBe(204);
    expect(inserts).toEqual([]);
  });

  test("a known key returns 204 and inserts one row with the site, kind and name", async () => {
    const { deps, inserts } = fakeDeps();
    const res = await collect(jsonPost(knownBody), env, deps);

    expect(res.status).toBe(204);
    expect(inserts).toHaveLength(1);
    expect(inserts[0]).toMatchObject({ site: "souk", kind: "event", name: "/pricing" });
  });

  test("a failing known-key lookup returns 503 with CORS", async () => {
    const { deps, inserts } = fakeDeps({ hasThrows: true });
    const res = await collect(jsonPost(knownBody), env, deps);

    expect(res.status).toBe(503);
    expect(res.headers.get(CORS_ORIGIN)).toBe("*");
    expect(inserts).toEqual([]);
  });

  test("invalid JSON returns 400", async () => {
    const { deps } = fakeDeps();
    const res = await collect(jsonPost("{"), env, deps);

    expect(res.status).toBe(400);
    expect(res.headers.get(CORS_ORIGIN)).toBe("*");
  });

  test("a chunked body with no content-length is capped at 413, and reading stops", async () => {
    const { deps, inserts } = fakeDeps();
    let pulled = 0;
    const chunk = new TextEncoder().encode("a".repeat(1024));
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (pulled >= 100) return controller.close();
        pulled++;
        controller.enqueue(chunk);
      },
    });
    const request = new Request(URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: stream,
    });
    expect(request.headers.get("content-length")).toBeNull();

    const res = await collect(request, env, deps);

    expect(res.status).toBe(413);
    expect(res.headers.get(CORS_ORIGIN)).toBe("*");
    expect(pulled).toBeLessThanOrEqual(20);
    expect(inserts).toEqual([]);
  });

  test("a non-digit content-length returns 400", async () => {
    const { deps } = fakeDeps();
    const request = new Request(URL, {
      method: "POST",
      headers: { "content-type": "application/json", "content-length": "12abc" },
      body: knownBody,
    });

    const res = await collect(request, env, deps);

    expect(res.status).toBe(400);
  });

  test("a failing insert returns 500 with CORS", async () => {
    const { deps } = fakeDeps({ insertThrows: true });
    const res = await collect(jsonPost(knownBody), env, deps);

    expect(res.status).toBe(500);
    expect(res.headers.get(CORS_ORIGIN)).toBe("*");
  });

  test("a throwing dependency factory still answers 500 with CORS, and logs the failure", async () => {
    const failure = new Error("deps down");
    const spy = spyOn(console, "error").mockImplementation(() => {});
    try {
      const res = await collectWith(jsonPost(knownBody), env, () => {
        throw failure;
      });

      expect(res.status).toBe(500);
      expect(res.headers.get(CORS_ORIGIN)).toBe("*");
      expect(spy).toHaveBeenCalledWith("collect failed", failure);
    } finally {
      spy.mockRestore();
    }
  });
});
