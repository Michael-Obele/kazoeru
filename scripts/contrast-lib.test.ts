/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import {
  compositeOver,
  contrastRatio,
  encodeSrgb,
  oklchToLinearSrgb,
  parseOklch,
  parseTokens,
  relativeLuminance,
} from "./contrast-lib";

const WHITE = oklchToLinearSrgb({ l: 1, c: 0, h: 0, alpha: 1 });
const BLACK = oklchToLinearSrgb({ l: 0, c: 0, h: 0, alpha: 1 });

describe("parseOklch", () => {
  test("reads an opaque oklch value", () => {
    expect(parseOklch("oklch(0.556 0 0)")).toEqual({ l: 0.556, c: 0, h: 0, alpha: 1 });
  });

  test("reads a percentage alpha", () => {
    expect(parseOklch("oklch(1 0 0 / 10%)")).toEqual({ l: 1, c: 0, h: 0, alpha: 0.1 });
  });

  test("reads a numeric alpha", () => {
    expect(parseOklch("oklch(0.5 0.1 200 / 0.25)")?.alpha).toBe(0.25);
  });

  test("returns null for a value that is not oklch", () => {
    expect(parseOklch("#ffffff")).toBeNull();
    expect(parseOklch("hsl(0 0% 100%)")).toBeNull();
  });
});

describe("oklchToLinearSrgb", () => {
  test("white and black map to 1 and 0 on every channel", () => {
    for (const channel of WHITE) expect(channel).toBeCloseTo(1, 4);
    for (const channel of BLACK) expect(channel).toBeCloseTo(0, 4);
  });
});

describe("chromatic oklch to sRGB", () => {
  // Each value is the CSS Color 4 sRGB primary written in OKLCH. After gamma encoding and
  // clamping, every channel must land within 2 of the 0 to 255 target.
  const cases: Array<[string, string, [number, number, number]]> = [
    ["red", "oklch(0.628 0.2577 29.23)", [255, 0, 0]],
    ["blue", "oklch(0.452 0.3132 264.05)", [0, 0, 255]],
    ["green", "oklch(0.866 0.2948 142.5)", [0, 255, 0]],
  ];

  for (const [name, css, target] of cases) {
    test(`${name} (${css}) converts to about rgb(${target.join(", ")})`, () => {
      const value = parseOklch(css);
      if (!value) throw new Error(`parseOklch rejected ${css}`);
      const bytes = oklchToLinearSrgb(value).map((channel) =>
        Math.round(encodeSrgb(channel) * 255),
      );
      bytes.forEach((byte, index) => {
        expect(Math.abs(byte - target[index])).toBeLessThanOrEqual(2);
      });
    });
  }

  test("pure red on white is about 4.0:1", () => {
    const value = parseOklch("oklch(0.628 0.2577 29.23)");
    if (!value) throw new Error("parseOklch rejected the red primary");
    const ratio = contrastRatio(oklchToLinearSrgb(value), WHITE);
    expect(ratio).toBeGreaterThanOrEqual(3.99);
    expect(ratio).toBeLessThanOrEqual(4.0);
  });
});

describe("contrastRatio", () => {
  test("black on white is 21", () => {
    expect(contrastRatio(BLACK, WHITE)).toBeCloseTo(21, 1);
  });

  test("white on white is 1", () => {
    expect(contrastRatio(WHITE, WHITE)).toBeCloseTo(1, 4);
  });

  test("is symmetric", () => {
    const grey = oklchToLinearSrgb({ l: 0.5, c: 0, h: 0, alpha: 1 });
    expect(contrastRatio(grey, WHITE)).toBeCloseTo(contrastRatio(WHITE, grey), 10);
  });

  test("oklch(0.556 0 0) on white is about 4.7:1 (fails AAA)", () => {
    const grey = oklchToLinearSrgb({ l: 0.556, c: 0, h: 0, alpha: 1 });
    const ratio = contrastRatio(grey, WHITE);
    expect(ratio).toBeGreaterThan(4.5);
    expect(ratio).toBeLessThan(4.8);
  });
});

describe("compositeOver", () => {
  test("white at 10% over oklch(0.145 0 0) matches the hand-computed value", () => {
    const fg = oklchToLinearSrgb({ l: 1, c: 0, h: 0, alpha: 1 });
    const bg = oklchToLinearSrgb({ l: 0.145, c: 0, h: 0, alpha: 1 });
    const out = compositeOver(fg, 0.1, bg);
    // Hand value: encode bg to sRGB 0.0394, mix 0.1 * 1 + 0.9 * 0.0394 = 0.1355,
    // decode back to linear: 0.0165 on each channel.
    for (const channel of out) expect(channel).toBeCloseTo(0.0165, 3);
  });

  test("alpha 1 returns the foreground and alpha 0 the background", () => {
    const fg = oklchToLinearSrgb({ l: 0.3, c: 0, h: 0, alpha: 1 });
    const bg = oklchToLinearSrgb({ l: 0.9, c: 0, h: 0, alpha: 1 });
    expect(compositeOver(fg, 1, bg)[0]).toBeCloseTo(fg[0], 6);
    expect(compositeOver(fg, 0, bg)[0]).toBeCloseTo(bg[0], 6);
  });
});

describe("relativeLuminance", () => {
  test("is 1 for white and 0 for black", () => {
    expect(relativeLuminance(WHITE)).toBeCloseTo(1, 4);
    expect(relativeLuminance(BLACK)).toBeCloseTo(0, 4);
  });
});

describe("parseTokens", () => {
  test("reads custom properties from one named block", () => {
    const css = `:root {\n  --a: oklch(1 0 0);\n  --b: oklch(0.5 0 0);\n}\n.dark {\n  --a: oklch(0 0 0);\n}`;
    expect(parseTokens(css, ":root")).toEqual({ a: "oklch(1 0 0)", b: "oklch(0.5 0 0)" });
    expect(parseTokens(css, ".dark")).toEqual({ a: "oklch(0 0 0)" });
  });
});
