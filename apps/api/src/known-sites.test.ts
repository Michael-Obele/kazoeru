import { describe, expect, test } from "bun:test";
import {
  createKnownSites,
  MAX_BODY_BYTES,
  readBoundedBody,
  readCollectBody,
  RETRY_BACKOFF_MS,
} from "./db";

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

/** True when the promise rejects. The rejection value is not inspected. */
async function rejects(promise: Promise<unknown>): Promise<boolean> {
  try {
    await promise;
    return false;
  } catch {
    return true;
  }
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

  test("serves the stale set when a reload fails, and retries after the backoff window", async () => {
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

    // Inside the backoff window the stale set is served and no load runs.
    down = false;
    expect(await known.has("souk")).toBe(true);
    expect(calls).toBe(2);

    // Once the window has passed, the next call tries the load again.
    clock.advance(RETRY_BACKOFF_MS);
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

  test("five concurrent has() calls on a cold cache share one load", async () => {
    let calls = 0;
    const known = createKnownSites(
      async () => {
        calls++;
        await new Promise((resolve) => setTimeout(resolve, 5));
        return ["souk"];
      },
      60_000,
      fakeClock().now,
    );

    const answers = await Promise.all(Array.from({ length: 5 }, () => known.has("souk")));
    expect(answers).toEqual([true, true, true, true, true]);
    expect(calls).toBe(1);
  });

  test("a failed cold load blocks reloads until the backoff window passes", async () => {
    const clock = fakeClock();
    let calls = 0;
    let down = true;
    const known = createKnownSites(
      async () => {
        calls++;
        if (down) throw new Error("db down");
        return ["souk"];
      },
      60_000,
      clock.now,
    );

    expect(await rejects(known.has("souk"))).toBe(true);
    expect(calls).toBe(1);

    // Calls inside the window fail without starting another load.
    expect(await rejects(known.has("souk"))).toBe(true);
    clock.advance(RETRY_BACKOFF_MS - 1);
    expect(await rejects(known.has("souk"))).toBe(true);
    expect(calls).toBe(1);

    // At the end of the window a load runs and its success clears the backoff.
    clock.advance(1);
    down = false;
    expect(await known.has("souk")).toBe(true);
    expect(calls).toBe(2);

    // A cache that expires after a success reloads at once, with no backoff.
    clock.advance(60_000);
    expect(await known.has("souk")).toBe(true);
    expect(calls).toBe(3);
  });

  test("a load that never resolves rejects after the timeout", async () => {
    const known = createKnownSites(
      () => new Promise<string[]>(() => {}),
      60_000,
      fakeClock().now,
      20,
    );

    expect(await rejects(known.has("souk"))).toBe(true);
  });

  test("a hung reload serves the stale set after the timeout", async () => {
    const clock = fakeClock();
    let hang = false;
    const known = createKnownSites(
      () => (hang ? new Promise<string[]>(() => {}) : Promise.resolve(["souk"])),
      60_000,
      clock.now,
      20,
    );

    expect(await known.has("souk")).toBe(true);
    clock.advance(60_000);
    hang = true;
    expect(await known.has("souk")).toBe(true);
  });

  test("a timed-out load is not started again while the first one is still pending", async () => {
    const clock = fakeClock();
    let calls = 0;
    const known = createKnownSites(
      () => {
        calls++;
        return new Promise<string[]>(() => {});
      },
      60_000,
      clock.now,
      20,
      1,
    );

    // Each cycle: the caller times out, the backoff window passes, and the next caller arrives.
    for (let cycle = 0; cycle < 4; cycle++) {
      expect(await rejects(known.has("souk"))).toBe(true);
      clock.advance(1);
    }
    expect(calls).toBe(1);
  });

  test("a load that settles after the caller timed out fills the cache and clears the backoff", async () => {
    let calls = 0;
    let finish: (keys: string[]) => void = () => {};
    const known = createKnownSites(
      () => {
        calls++;
        return new Promise<string[]>((resolve) => {
          finish = resolve;
        });
      },
      60_000,
      fakeClock().now,
      20,
    );

    expect(await rejects(known.has("souk"))).toBe(true);
    finish(["souk"]);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(await known.has("souk")).toBe(true);
    expect(calls).toBe(1);
  });

  test("a load that fails after the caller timed out keeps the backoff", async () => {
    const clock = fakeClock();
    let calls = 0;
    let fail: (error: Error) => void = () => {};
    const known = createKnownSites(
      () => {
        calls++;
        return new Promise<string[]>((_, reject) => {
          fail = reject;
        });
      },
      60_000,
      clock.now,
      20,
    );

    expect(await rejects(known.has("souk"))).toBe(true);
    fail(new Error("db down"));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(await rejects(known.has("souk"))).toBe(true);
    expect(calls).toBe(1);
    clock.advance(RETRY_BACKOFF_MS);
    expect(await rejects(known.has("souk"))).toBe(true);
    expect(calls).toBe(2);
  });

  test("a load that throws synchronously is treated as a failed load", async () => {
    const known = createKnownSites(
      () => {
        throw new Error("sync boom");
      },
      60_000,
      fakeClock().now,
    );

    let message = "";
    try {
      await known.has("souk");
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toBe("sync boom");
  });
});

/** Builds valid JSON of exactly `length` characters. */
function jsonOfLength(length: number): string {
  const prefix = '{"k":"souk","t":"event","n":"x","r":"';
  const suffix = '"}';
  return prefix + "a".repeat(length - prefix.length - suffix.length) + suffix;
}

/** A POST request whose body is the given text, with no content-length set by the test. */
function bodyRequest(text: string): Request {
  return new Request("https://api.test/collect", { method: "POST", body: text });
}

describe("readBoundedBody", () => {
  test("exactly MAX_BODY_BYTES bytes passes", async () => {
    expect(MAX_BODY_BYTES).toBe(16_384);
    const read = await readBoundedBody(bodyRequest(jsonOfLength(16_384)), MAX_BODY_BYTES);
    expect(read).toEqual({ ok: true, text: jsonOfLength(16_384) });
  });

  test("one byte over the cap is 413", async () => {
    expect(await readBoundedBody(bodyRequest(jsonOfLength(16_385)), MAX_BODY_BYTES)).toEqual({
      ok: false,
      status: 413,
    });
  });

  test("the cap counts UTF-8 bytes, not characters", async () => {
    // 8 193 characters of "é" is 16 386 bytes, past the cap, though fewer than 16 384 characters.
    const text = "é".repeat(8_193);
    expect(text.length).toBeLessThan(MAX_BODY_BYTES);
    expect(await readBoundedBody(bodyRequest(text), MAX_BODY_BYTES)).toEqual({
      ok: false,
      status: 413,
    });
  });

  test("a chunked body over the cap is 413 and the reader stops pulling", async () => {
    let pulled = 0;
    const chunk = new TextEncoder().encode("a".repeat(1024));
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (pulled >= 100) return controller.close();
        pulled++;
        controller.enqueue(chunk);
      },
    });
    const request = new Request("https://api.test/collect", { method: "POST", body: stream });

    expect(await readBoundedBody(request, MAX_BODY_BYTES)).toEqual({ ok: false, status: 413 });
    expect(pulled).toBeLessThanOrEqual(20);
  });

  test("a body whose stream throws is 400", async () => {
    const stream = new ReadableStream<Uint8Array>({
      pull() {
        throw new Error("client aborted");
      },
    });
    const request = new Request("https://api.test/collect", { method: "POST", body: stream });

    expect(await readBoundedBody(request, MAX_BODY_BYTES)).toEqual({ ok: false, status: 400 });
  });
});

describe("readCollectBody", () => {
  test("valid JSON is ok with the parsed value", () => {
    expect(readCollectBody('{"k":"souk"}')).toEqual({ ok: true, value: { k: "souk" } });
  });

  test("invalid JSON is 400", () => {
    expect(readCollectBody('{"k":')).toEqual({ ok: false, status: 400 });
  });
});
