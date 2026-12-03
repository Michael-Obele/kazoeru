/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "./contrast";

const REAL_CSS = fileURLToPath(new URL("../apps/web/src/routes/layout.css", import.meta.url));
const REAL_TEXT = readFileSync(REAL_CSS, "utf8");

/** Writes `css` to a fresh temporary stylesheet, runs `body` with its path, then removes it. */
function withStylesheet<T>(css: string, body: (path: string) => T): T {
  const dir = mkdtempSync(join(process.env.KIROCREW_SCRATCH || tmpdir(), "contrast-test-"));
  const path = join(dir, "layout.css");
  try {
    writeFileSync(path, css);
    return body(path);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("run on the real stylesheet", () => {
  test("passes every pair", () => {
    expect(run(REAL_CSS).failed).toBe(false);
  });

  test("every token the pair list uses parses in both the light and dark blocks", () => {
    expect(run(REAL_CSS).unparsed).toEqual([]);
  });
});

describe("run on a stylesheet with a failing token", () => {
  test("a muted-foreground that is too light fails its pair", () => {
    const css = REAL_TEXT.replace(
      "--muted-foreground: oklch(0.43 0 0);",
      "--muted-foreground: oklch(0.8 0 0);",
    );
    expect(css).not.toBe(REAL_TEXT);

    withStylesheet(css, (path) => {
      const result = run(path);
      expect(result.failed).toBe(true);
      const row = result.rows.find(
        (candidate) =>
          candidate.mode === "light" && candidate.label === "muted-foreground on background",
      );
      expect(row?.passed).toBe(false);
    });
  });
});

describe("run on a stylesheet missing a token", () => {
  test("a missing --ring is reported as unparsed and fails the run", () => {
    const css = REAL_TEXT.replace("  --ring: oklch(0.64 0 0);\n", "");
    expect(css).not.toBe(REAL_TEXT);

    withStylesheet(css, (path) => {
      const result = run(path);
      expect(result.failed).toBe(true);
      expect(
        result.unparsed.some((issue) => issue.startsWith("light:") && issue.includes("--ring")),
      ).toBe(true);
      const row = result.rows.find(
        (candidate) =>
          candidate.mode === "light" && candidate.label === "ring (focus) over background",
      );
      expect(row?.ratio).toBeNull();
      expect(row?.passed).toBe(false);
    });
  });
});
