// WCAG AAA contrast check of the colour tokens in apps/web/src/routes/layout.css.
// Usage: bun scripts/contrast.ts   (exits 1 when a pair fails or a token cannot be parsed)

// The runtime globals, typed locally so the check needs no Node or Bun type package.
declare const process: { exit(code: number): never };
declare const Bun: { file(path: URL): { text(): Promise<string> } };

import {
  compositeOver,
  contrastRatio,
  oklchToLinearSrgb,
  parseOklch,
  parseTokens,
  type Rgb,
} from "./contrast-lib";

const CSS_URL = new URL("../apps/web/src/routes/layout.css", import.meta.url);
const TEXT_REQUIRED = 7;
const NON_TEXT_REQUIRED = 3;

type Mode = "light" | "dark";

/** A background: an opaque token, or a translucent token composited over another token. */
interface Backdrop {
  token: string;
  alpha?: number;
  over?: string;
}

interface Pair {
  label: string;
  fg: string;
  bg: Backdrop;
  required: number;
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

const unparsed: string[] = [];
const missing: string[] = [];

/** Resolves a token to linear sRGB, or null when it is absent or not oklch. Translucent tokens are composited over `backdrop`. */
function resolveToken(
  name: string,
  tokens: Record<string, string>,
  mode: Mode,
  backdrop?: Rgb,
): Rgb | null {
  const raw = tokens[name];
  if (raw === undefined) {
    missing.push(`${mode}: --${name} is not defined`);
    return null;
  }
  const value = parseOklch(raw);
  if (!value) {
    unparsed.push(`${mode}: --${name}: ${raw}`);
    return null;
  }
  const rgb = oklchToLinearSrgb(value);
  if (value.alpha >= 1) return rgb;
  if (!backdrop) {
    unparsed.push(`${mode}: --${name} is translucent with no backdrop: ${raw}`);
    return null;
  }
  return compositeOver(rgb, value.alpha, backdrop);
}

/** Resolves a background spec, compositing a tinted token over its `over` token. */
function resolveBackdrop(spec: Backdrop, tokens: Record<string, string>, mode: Mode): Rgb | null {
  if (spec.alpha === undefined) return resolveToken(spec.token, tokens, mode);
  const base = resolveToken(spec.token, tokens, mode);
  if (!base) return null;
  const under = spec.over ? resolveToken(spec.over, tokens, mode) : null;
  if (!under) return null;
  return compositeOver(base, spec.alpha, under);
}

interface Row {
  mode: Mode;
  label: string;
  ratio: number | null;
  required: number;
}

function evaluate(pair: Pair, tokens: Record<string, string>, mode: Mode): Row {
  const bg = resolveBackdrop(pair.bg, tokens, mode);
  const fg = bg ? resolveToken(pair.fg, tokens, mode, bg) : null;
  const ratio = fg && bg ? contrastRatio(fg, bg) : null;
  return { mode, label: pair.label, ratio, required: pair.required };
}

async function main(): Promise<void> {
  const css = await Bun.file(CSS_URL).text();
  const themes: Record<Mode, Record<string, string>> = {
    light: parseTokens(css, ":root"),
    dark: parseTokens(css, ".dark"),
  };
  if (Object.keys(themes.light).length === 0) missing.push("light: no :root block found");
  if (Object.keys(themes.dark).length === 0) missing.push("dark: no .dark block found");

  const rows: Row[] = [];
  for (const mode of ["light", "dark"] as const) {
    for (const pair of [...TEXT_PAIRS, ...NON_TEXT_PAIRS]) {
      rows.push(evaluate(pair, themes[mode], mode));
    }
  }

  const failures = rows.filter((row) => row.ratio === null || row.ratio < row.required);
  const labelWidth = Math.max(...rows.map((row) => row.label.length));

  console.log(
    `${"RESULT".padEnd(6)} ${"MODE".padEnd(6)} ${"PAIR".padEnd(labelWidth)}  RATIO  REQUIRED`,
  );
  for (const row of rows) {
    const passed = row.ratio !== null && row.ratio >= row.required;
    const ratio = row.ratio === null ? "  n/a" : row.ratio.toFixed(2).padStart(5);
    console.log(
      `${(passed ? "PASS" : "FAIL").padEnd(6)} ${row.mode.padEnd(6)} ${row.label.padEnd(labelWidth)}  ${ratio}  ${row.required.toFixed(1)}:1`,
    );
  }

  for (const issue of [...missing, ...unparsed]) console.log(`UNPARSED ${issue}`);

  const passedCount = rows.length - failures.length;
  console.log(`\n${passedCount}/${rows.length} pairs pass.`);
  process.exit(failures.length > 0 || missing.length > 0 || unparsed.length > 0 ? 1 : 0);
}

await main();
