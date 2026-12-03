// Pure colour maths for the WCAG contrast check: OKLCH to linear sRGB, alpha
// compositing, relative luminance and the contrast ratio. No I/O, no dependencies.

/** Linear-light sRGB channels, each 0 to 1. */
export type Rgb = readonly [number, number, number];

export interface Oklch {
  l: number;
  c: number;
  h: number;
  alpha: number;
}

const OKLCH_PATTERN =
  /^oklch\(\s*(-?[\d.]+)(%?)\s+(-?[\d.]+)\s+(-?[\d.]+)(?:\s*\/\s*(-?[\d.]+)(%?))?\s*\)$/;

/** Parses `oklch(L C H)` or `oklch(L C H / A)` with `A` as a number or percentage. Returns null for anything else. */
export function parseOklch(value: string): Oklch | null {
  const match = OKLCH_PATTERN.exec(value.trim());
  if (!match) return null;
  const [, lRaw, lPercent, cRaw, hRaw, aRaw, aPercent] = match;
  const l = Number(lRaw) / (lPercent ? 100 : 1);
  const c = Number(cRaw);
  const h = Number(hRaw);
  let alpha = 1;
  if (aRaw !== undefined) {
    alpha = Number(aRaw) / (aPercent ? 100 : 1);
  }
  if ([l, c, h, alpha].some((n) => Number.isNaN(n))) return null;
  return { l, c, h, alpha };
}

/** OKLCH (ignoring alpha) to clamped linear-light sRGB. */
export function oklchToLinearSrgb({ l, c, h }: Oklch): Rgb {
  const radians = (h * Math.PI) / 180;
  const a = c * Math.cos(radians);
  const b = c * Math.sin(radians);

  const lp = l + 0.3963377774 * a + 0.2158037573 * b;
  const mp = l - 0.1055613458 * a - 0.0638541728 * b;
  const sp = l - 0.0894841775 * a - 1.291485548 * b;

  const L = lp ** 3;
  const M = mp ** 3;
  const S = sp ** 3;

  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  return [
    clamp(4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S),
    clamp(-1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S),
    clamp(-0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S),
  ];
}

export function encodeSrgb(linear: number): number {
  return linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055;
}

function decodeSrgb(encoded: number): number {
  return encoded <= 0.04045 ? encoded / 12.92 : ((encoded + 0.055) / 1.055) ** 2.4;
}

/**
 * Composites `fg` at `alpha` over an opaque `bg`, the way a browser paints a
 * translucent colour: the mix happens on gamma-encoded sRGB values.
 */
export function compositeOver(fg: Rgb, alpha: number, bg: Rgb): Rgb {
  const mix = (i: 0 | 1 | 2) =>
    decodeSrgb(alpha * encodeSrgb(fg[i]) + (1 - alpha) * encodeSrgb(bg[i]));
  return [mix(0), mix(1), mix(2)];
}

/** WCAG relative luminance of linear-light sRGB. */
export function relativeLuminance([r, g, b]: Rgb): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, from 1 to 21. Order of the arguments does not matter. */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Reads every `--name: value;` declaration inside the first block whose selector is `selector`. */
export function parseTokens(css: string, selector: string): Record<string, string> {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const block = new RegExp(`(?:^|[\\s,}])${escaped}\\s*\\{([^}]*)\\}`).exec(css);
  if (!block) return {};
  const tokens: Record<string, string> = {};
  for (const declaration of block[1].matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
    tokens[declaration[1]] = declaration[2].trim();
  }
  return tokens;
}
