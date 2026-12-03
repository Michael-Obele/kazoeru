// WCAG AAA contrast check of the colour tokens in apps/web/src/routes/layout.css.
// Usage: bun scripts/contrast.ts   (exits 1 when a pair fails or a token cannot be parsed)

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// The runtime global, typed locally so the check needs no Node type package.
declare const process: { exit(code: number): never };

import {
  compositeOver,
  contrastRatio,
  type Oklch,
  oklchToLinearSrgb,
  parseOklch,
  parseTokens,
  type Rgb,
} from "./contrast-lib";

const CSS_PATH = fileURLToPath(new URL("../apps/web/src/routes/layout.css", import.meta.url));
const TEXT_REQUIRED = 7;
const NON_TEXT_REQUIRED = 3;

type Mode = "light" | "dark";

/**
 * A background as the component paints it.
 * - `token` alone: the token itself, opaque or translucent over `over`.
 * - `alpha` with `over`: a Tailwind opacity modifier (`bg-destructive/20`), applied to the
 *   token's own alpha and composited over the opaque `over` token.
 * - `mix`: a Tailwind `color-mix(in oklch, token, with percent%)`, as the secondary hover uses.
 */
interface Backdrop {
  token: string;
  alpha?: number;
  over?: string;
  mix?: { with: string; percent: number };
}

interface Pair {
  label: string;
  fg: string;
  bg: Backdrop;
  required: number;
  /** Only check these themes. Omitted means both. */
  modes?: Mode[];
}

const TEXT_PAIRS: Pair[] = [
  {
    label: "foreground on background",
    fg: "foreground",
    bg: { token: "background" },
    required: TEXT_REQUIRED,
  },
  {
    label: "card-foreground on card",
    fg: "card-foreground",
    bg: { token: "card" },
    required: TEXT_REQUIRED,
  },
  {
    label: "popover-foreground on popover",
    fg: "popover-foreground",
    bg: { token: "popover" },
    required: TEXT_REQUIRED,
  },
  {
    label: "primary-foreground on primary",
    fg: "primary-foreground",
    bg: { token: "primary" },
    required: TEXT_REQUIRED,
  },
  {
    label: "secondary-foreground on secondary",
    fg: "secondary-foreground",
    bg: { token: "secondary" },
    required: TEXT_REQUIRED,
  },
  {
    label: "accent-foreground on accent",
    fg: "accent-foreground",
    bg: { token: "accent" },
    required: TEXT_REQUIRED,
  },
  {
    label: "muted-foreground on background",
    fg: "muted-foreground",
    bg: { token: "background" },
    required: TEXT_REQUIRED,
  },
  {
    label: "muted-foreground on card",
    fg: "muted-foreground",
    bg: { token: "card" },
    required: TEXT_REQUIRED,
  },
  {
    label: "muted-foreground on muted",
    fg: "muted-foreground",
    bg: { token: "muted" },
    required: TEXT_REQUIRED,
  },
  {
    label: "muted-foreground on secondary",
    fg: "muted-foreground",
    bg: { token: "secondary" },
    required: TEXT_REQUIRED,
  },
  {
    label: "destructive on background",
    fg: "destructive",
    bg: { token: "background" },
    required: TEXT_REQUIRED,
  },
  {
    label: "destructive on card",
    fg: "destructive",
    bg: { token: "card" },
    required: TEXT_REQUIRED,
  },
  {
    label: "destructive on destructive 10% over background (badge)",
    fg: "destructive",
    bg: { token: "destructive", alpha: 0.1, over: "background" },
    required: TEXT_REQUIRED,
  },
  {
    label: "destructive on destructive 10% over card (badge)",
    fg: "destructive",
    bg: { token: "destructive", alpha: 0.1, over: "card" },
    required: TEXT_REQUIRED,
  },
  {
    label: "destructive on destructive 20% over background (button and badge hover)",
    fg: "destructive",
    bg: { token: "destructive", alpha: 0.2, over: "background" },
    required: TEXT_REQUIRED,
  },
  {
    label: "destructive on destructive 20% over card (button and badge hover)",
    fg: "destructive",
    bg: { token: "destructive", alpha: 0.2, over: "card" },
    required: TEXT_REQUIRED,
  },
  {
    label: "destructive on destructive 30% over card (button dark hover)",
    fg: "destructive",
    bg: { token: "destructive", alpha: 0.3, over: "card" },
    required: TEXT_REQUIRED,
    modes: ["dark"],
  },
  {
    label: "primary-foreground on primary 80% over background (primary hover)",
    fg: "primary-foreground",
    bg: { token: "primary", alpha: 0.8, over: "background" },
    required: TEXT_REQUIRED,
  },
  {
    label: "foreground on muted (ghost and outline hover)",
    fg: "foreground",
    bg: { token: "muted" },
    required: TEXT_REQUIRED,
  },
  {
    label: "foreground on muted 50% over background (table row hover)",
    fg: "foreground",
    bg: { token: "muted", alpha: 0.5, over: "background" },
    required: TEXT_REQUIRED,
  },
  {
    label: "foreground on muted 50% over card (table row hover)",
    fg: "foreground",
    bg: { token: "muted", alpha: 0.5, over: "card" },
    required: TEXT_REQUIRED,
  },
  {
    label: "muted-foreground on muted 50% over background (ghost dark hover)",
    fg: "muted-foreground",
    bg: { token: "muted", alpha: 0.5, over: "background" },
    required: TEXT_REQUIRED,
  },
  {
    label: "muted-foreground on muted 50% over card (ghost dark hover)",
    fg: "muted-foreground",
    bg: { token: "muted", alpha: 0.5, over: "card" },
    required: TEXT_REQUIRED,
  },
  {
    label: "foreground on accent (accent hover)",
    fg: "foreground",
    bg: { token: "accent" },
    required: TEXT_REQUIRED,
  },
  {
    label: "muted-foreground on accent (accent hover)",
    fg: "muted-foreground",
    bg: { token: "accent" },
    required: TEXT_REQUIRED,
  },
  {
    label: "secondary-foreground on secondary hover (secondary mixed 5% foreground)",
    fg: "secondary-foreground",
    bg: { token: "secondary", mix: { with: "foreground", percent: 5 } },
    required: TEXT_REQUIRED,
  },
  {
    label: "foreground on input 30% over background (outline button dark)",
    fg: "foreground",
    bg: { token: "input", alpha: 0.3, over: "background" },
    required: TEXT_REQUIRED,
    modes: ["dark"],
  },
  {
    label: "foreground on input 30% over card (outline button dark)",
    fg: "foreground",
    bg: { token: "input", alpha: 0.3, over: "card" },
    required: TEXT_REQUIRED,
    modes: ["dark"],
  },
  {
    label: "foreground on input 50% over background (outline and select hover dark)",
    fg: "foreground",
    bg: { token: "input", alpha: 0.5, over: "background" },
    required: TEXT_REQUIRED,
    modes: ["dark"],
  },
  {
    label: "foreground on input 50% over card (outline and select hover dark)",
    fg: "foreground",
    bg: { token: "input", alpha: 0.5, over: "card" },
    required: TEXT_REQUIRED,
    modes: ["dark"],
  },
  {
    label: "background on foreground (tooltip)",
    fg: "background",
    bg: { token: "foreground" },
    required: TEXT_REQUIRED,
  },
];

/**
 * Pairs that belong only to a shadcn Button variant state the app never renders. They are
 * printed as SKIP and do not affect the exit code. `tailwind` is the class the Button uses,
 * and the guard test checks it is still on the Button and absent from the Badge. Remove an
 * entry once the app uses that variant.
 */
export const EXCLUDED_UNUSED_VARIANTS: {
  mode: Mode;
  label: string;
  tailwind: string;
  reason: string;
}[] = [
  {
    mode: "dark",
    label: "destructive on destructive 30% over card (button dark hover)",
    tailwind: "dark:hover:bg-destructive/30",
    reason: "destructive Button variant is unused in the app; its dark hover is not rendered",
  },
];

const NON_TEXT_PAIRS: Pair[] = [
  {
    label: "input (field border) over background",
    fg: "input",
    bg: { token: "background" },
    required: NON_TEXT_REQUIRED,
  },
  {
    label: "input (field border) over card",
    fg: "input",
    bg: { token: "card" },
    required: NON_TEXT_REQUIRED,
  },
  {
    label: "ring (focus) over background",
    fg: "ring",
    bg: { token: "background" },
    required: NON_TEXT_REQUIRED,
  },
  {
    label: "ring (focus) over card",
    fg: "ring",
    bg: { token: "card" },
    required: NON_TEXT_REQUIRED,
  },
  {
    label: "primary (chart line) over background",
    fg: "primary",
    bg: { token: "background" },
    required: NON_TEXT_REQUIRED,
  },
  {
    label: "primary (chart line) over card",
    fg: "primary",
    bg: { token: "card" },
    required: NON_TEXT_REQUIRED,
  },
  {
    label: "muted-foreground (dashed chart line) over card",
    fg: "muted-foreground",
    bg: { token: "card" },
    required: NON_TEXT_REQUIRED,
  },
];

/** Resolves a token to linear sRGB, or null when it is absent or not oklch. Translucent tokens are composited over `backdrop`. */
function resolveToken(
  name: string,
  tokens: Record<string, string>,
  mode: Mode,
  issues: string[],
  backdrop?: Rgb,
): Rgb | null {
  const raw = tokens[name];
  if (raw === undefined) {
    issues.push(`${mode}: --${name} is not defined`);
    return null;
  }
  const value = parseOklch(raw);
  if (!value) {
    issues.push(`${mode}: --${name}: ${raw}`);
    return null;
  }
  const rgb = oklchToLinearSrgb(value);
  if (value.alpha >= 1) return rgb;
  if (!backdrop) {
    issues.push(`${mode}: --${name} is translucent with no backdrop: ${raw}`);
    return null;
  }
  return compositeOver(rgb, value.alpha, backdrop);
}

/** Reads a token as parsed oklch, or records why it cannot be read. */
function readOklch(
  name: string,
  tokens: Record<string, string>,
  mode: Mode,
  issues: string[],
): Oklch | null {
  const raw = tokens[name];
  if (raw === undefined) {
    issues.push(`${mode}: --${name} is not defined`);
    return null;
  }
  const value = parseOklch(raw);
  if (!value) {
    issues.push(`${mode}: --${name}: ${raw}`);
    return null;
  }
  return value;
}

/** Resolves a background spec to linear sRGB, following the Backdrop rules above. */
function resolveBackdrop(
  spec: Backdrop,
  tokens: Record<string, string>,
  mode: Mode,
  issues: string[],
): Rgb | null {
  if (spec.mix) {
    const base = readOklch(spec.token, tokens, mode, issues);
    const other = readOklch(spec.mix.with, tokens, mode, issues);
    if (!base || !other) return null;
    // color-mix in oklch: lightness and chroma interpolate linearly. The hue comes from the
    // component carrying more weighted chroma, so achromatic inputs fall back to hue 0.
    const w = spec.mix.percent / 100;
    const hue = base.c * (1 - w) >= other.c * w ? base.h : other.h;
    return oklchToLinearSrgb({
      l: base.l * (1 - w) + other.l * w,
      c: base.c * (1 - w) + other.c * w,
      h: hue,
      alpha: 1,
    });
  }
  if (spec.alpha === undefined) return resolveToken(spec.token, tokens, mode, issues);
  const value = readOklch(spec.token, tokens, mode, issues);
  if (!value) return null;
  const under = spec.over ? resolveToken(spec.over, tokens, mode, issues) : null;
  if (!under) return null;
  // Tailwind multiplies the token's own alpha by the modifier: dark --input at 35% under
  // `bg-input/30` paints at 10.5%.
  return compositeOver(oklchToLinearSrgb(value), value.alpha * spec.alpha, under);
}

export interface Row {
  mode: Mode;
  label: string;
  ratio: number | null;
  required: number;
  passed: boolean;
  /** The reason this pair is excluded. Set rows are reported as SKIP and never fail the run. */
  skipped?: string;
}

export interface RunResult {
  rows: Row[];
  failed: boolean;
  /** Missing or unparsable tokens, each prefixed with its mode. Empty when every token resolves. */
  unparsed: string[];
}

function evaluate(pair: Pair, tokens: Record<string, string>, mode: Mode, issues: string[]): Row {
  const bg = resolveBackdrop(pair.bg, tokens, mode, issues);
  const fg = bg ? resolveToken(pair.fg, tokens, mode, issues, bg) : null;
  const ratio = fg && bg ? contrastRatio(fg, bg) : null;
  return {
    mode,
    label: pair.label,
    ratio,
    required: pair.required,
    passed: ratio !== null && ratio >= pair.required,
  };
}

/** Checks every pair in both themes of the stylesheet at `cssPath`. Prints nothing. */
export function run(cssPath: string): RunResult {
  const css = readFileSync(cssPath, "utf8");
  const themes: Record<Mode, Record<string, string>> = {
    light: parseTokens(css, ":root"),
    dark: parseTokens(css, ".dark"),
  };
  const unparsed: string[] = [];
  if (Object.keys(themes.light).length === 0) unparsed.push("light: no :root block found");
  if (Object.keys(themes.dark).length === 0) unparsed.push("dark: no .dark block found");

  const rows: Row[] = [];
  for (const mode of ["light", "dark"] as const) {
    for (const pair of [...TEXT_PAIRS, ...NON_TEXT_PAIRS]) {
      if (pair.modes && !pair.modes.includes(mode)) continue;
      const row = evaluate(pair, themes[mode], mode, unparsed);
      const excluded = EXCLUDED_UNUSED_VARIANTS.find(
        (entry) => entry.mode === mode && entry.label === pair.label,
      );
      if (excluded) row.skipped = excluded.reason;
      rows.push(row);
    }
  }

  const failed = rows.some((row) => !row.skipped && !row.passed) || unparsed.length > 0;
  return { rows, failed, unparsed };
}

function printReport({ rows, unparsed }: RunResult): void {
  const labelWidth = Math.max(...rows.map((row) => row.label.length));

  console.log(
    `${"RESULT".padEnd(6)} ${"MODE".padEnd(6)} ${"PAIR".padEnd(labelWidth)}  RATIO  REQUIRED`,
  );
  for (const row of rows) {
    const ratio = row.ratio === null ? "  n/a" : row.ratio.toFixed(2).padStart(5);
    const status = row.skipped ? "SKIP" : row.passed ? "PASS" : "FAIL";
    const reason = row.skipped ? `  (${row.skipped})` : "";
    console.log(
      `${status.padEnd(6)} ${row.mode.padEnd(6)} ${row.label.padEnd(labelWidth)}  ${ratio}  ${row.required.toFixed(1)}:1${reason}`,
    );
  }

  for (const issue of unparsed) console.log(`UNPARSED ${issue}`);

  const checked = rows.filter((row) => !row.skipped);
  const passedCount = checked.filter((row) => row.passed).length;
  const skippedCount = rows.length - checked.length;
  console.log(`\n${passedCount}/${checked.length} pairs pass, ${skippedCount} skipped.`);
}

if (import.meta.main) {
  const result = run(CSS_PATH);
  printReport(result);
  process.exit(result.failed ? 1 : 0);
}
