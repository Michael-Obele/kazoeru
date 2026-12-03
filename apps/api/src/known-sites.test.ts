import { describe, expect, test } from "bun:test";
import { createKnownSites, MAX_BODY_BYTES, readCollectBody } from "./db";

/** A clock the test moves by hand, so no real time passes. */
function fakeClock(start = 0) {
  let t = start;
  return {
    now: () => t,
    advance: (ms: number) => {
      t += ms;
    },
  };
}

describe("createKnownSites", () => {
  test("a cache hit within the ttl calls load once", async () => {
    const clock = fakeClock();
    let calls = 0;
    const known = createKnownSites(
      async () => {
        calls++;
        return ["souk"];
      },
      60_000,
      clock.now,
    );

    expect(await known.has("souk")).toBe(true);
    clock.advance(59_999);
    expect(await known.has("souk")).toBe(true);
    expect(calls).toBe(1);
  });

  test("an expired cache reloads and picks up a new key", async () => {
    const clock = fakeClock();
    let calls = 0;
    const known = createKnownSites(
      async () => {
        calls++;
        return calls === 1 ? ["souk"] : ["souk", "lingo"];
      },
      60_000,
      clock.now,
    );

    expect(await known.has("lingo")).toBe(false);
    clock.advance(60_000);
    expect(await known.has("lingo")).toBe(true);
    expect(calls).toBe(2);
  });

  test("serves the stale set when a reload fails, and retries on the next call", async () => {
    const clock = fakeClock();
    let calls = 0;
    let down = false;
    const known = createKnownSites(
      async () => {
        calls++;
        if (down) throw new Error("db down");
        return ["souk"];
      },
      60_000,
      clock.now,
    );

    expect(await known.has("souk")).toBe(true);
    clock.advance(60_000);
    down = true;
    expect(await known.has("souk")).toBe(true);
    expect(calls).toBe(2);

    // The failed reload did not extend the cache time, so the next call tries again.
    down = false;
    expect(await known.has("souk")).toBe(true);
    expect(calls).toBe(3);
  });

  test("a cold cache that fails to load throws", async () => {
    const known = createKnownSites(
      async () => {
        throw new Error("db down");
      },
      60_000,
      fakeClock().now,
    );

    let thrown: unknown;
    try {
      await known.has("souk");
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Error);
    expect((thrown as Error).message).toBe("db down");
  });

  test("an unknown key is false", async () => {
    const known = createKnownSites(async () => ["souk"], 60_000, fakeClock().now);

    expect(await known.has("smoke-test")).toBe(false);
    expect(await known.has("souk")).toBe(true);
  });
});

/** Builds valid JSON of exactly `length` characters. */
function jsonOfLength(length: number): string {
  const prefix = '{"k":"souk","t":"event","n":"x","r":"';
  const suffix = '"}';
  return prefix + "a".repeat(length - prefix.length - suffix.length) + suffix;
}

describe("readCollectBody", () => {
  test("exactly MAX_BODY_BYTES characters passes", () => {
    expect(MAX_BODY_BYTES).toBe(16_384);
    expect(readCollectBody(jsonOfLength(16_384))).toMatchObject({ ok: true });
  });

  test("one character over the cap is 413", () => {
    expect(readCollectBody(jsonOfLength(16_385))).toEqual({ status: 413 });
  });

  test("invalid JSON is 400", () => {
    expect(readCollectBody('{"k":')).toEqual({ status: 400 });
  });
});
