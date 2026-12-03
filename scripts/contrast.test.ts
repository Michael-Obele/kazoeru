/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { EXCLUDED_UNUSED_VARIANTS, run } from "./contrast";

const REAL_CSS = fileURLToPath(new URL("../apps/web/src/routes/layout.css", import.meta.url));
const REAL_TEXT = readFileSync(REAL_CSS, "utf8");
const APP_SRC = fileURLToPath(new URL("../apps/web/src", import.meta.url));
const UI_DIR = join(APP_SRC, "lib", "components", "ui");
const BUTTON_SOURCE = join(UI_DIR, "button", "button.svelte");
const BADGE_SOURCE = join(UI_DIR, "badge", "badge.svelte");

/** Every .svelte file under apps/web/src except the generated shadcn primitives. */
function appSvelteFiles(): string[] {
  return readdirSync(APP_SRC, { recursive: true })
    .map(String)
    .filter((file) => file.endsWith(".svelte"))
    .filter((file) => {
      const parts = relative(APP_SRC, join(APP_SRC, file)).split(sep);
      return !(parts[0] === "lib" && parts[1] === "components" && parts[2] === "ui");
    })
    .map((file) => join(APP_SRC, file));
}

/** `<Button` tags whose variant is destructive, as a literal or inside a braced expression. */
const DESTRUCTIVE_BUTTON =
  /<Button\b(?:[^>{}]|\{[^{}]*\})*?\bvariant\s*=\s*(?:"destructive"|\{[^}]*destructive[^}]*\})/g;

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

describe("destructive Button exclusion", () => {
  test("no <Button> in the app uses the destructive variant", () => {
    const offenders: string[] = [];
    for (const file of appSvelteFiles()) {
      const text = readFileSync(file, "utf8");
      for (const match of text.matchAll(DESTRUCTIVE_BUTTON)) {
        const line = text.slice(0, match.index).split("\n").length;
        offenders.push(`${file}:${line}`);
      }
    }
    if (offenders.length > 0) {
      throw new Error(
        `The destructive Button variant is now used at ${offenders.join(", ")}. ` +
          "Remove the exclusion in scripts/contrast.ts (EXCLUDED_UNUSED_VARIANTS) " +
          "and keep its pair checked.",
      );
    }
  });

  test("every excluded pair names a real pair that is skipped with a reason", () => {
    const rows = run(REAL_CSS).rows;
    for (const excluded of EXCLUDED_UNUSED_VARIANTS) {
      const row = rows.find(
        (candidate) => candidate.mode === excluded.mode && candidate.label === excluded.label,
      );
      expect(row, `no pair "${excluded.label}" in ${excluded.mode}`).toBeDefined();
      expect(row?.skipped).toBe(excluded.reason);
      expect(excluded.reason.trim().length).toBeGreaterThan(0);
    }
  });

  test("each excluded Tailwind class still exists on the Button and not on the Badge", () => {
    const button = readFileSync(BUTTON_SOURCE, "utf8");
    const badge = readFileSync(BADGE_SOURCE, "utf8");
    for (const excluded of EXCLUDED_UNUSED_VARIANTS) {
      expect(button, `${excluded.tailwind} missing from button.svelte`).toContain(
        excluded.tailwind,
      );
      const utility = excluded.tailwind.slice(excluded.tailwind.lastIndexOf(":") + 1);
      expect(badge.includes(utility), `Badge uses ${utility}; the exclusion must not hide it`).toBe(
        false,
      );
    }
  });
});
