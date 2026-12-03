import { describe, expect, test } from "bun:test";
import { sparklinePoints } from "./sparkline";

describe("sparklinePoints", () => {
  test("empty series gives an empty string", () => {
    expect(sparklinePoints([], 100, 20)).toBe("");
  });

  test("spreads points evenly and scales to the largest value", () => {
    expect(sparklinePoints([0, 5, 10], 100, 20)).toBe("2,18 50,10 98,2");
  });

  test("an all-zero series stays on the bottom edge", () => {
    expect(sparklinePoints([0, 0, 0], 100, 20)).toBe("2,18 50,18 98,18");
  });

  test("a single value sits at the left edge, scaled to its own maximum", () => {
    expect(sparklinePoints([5], 100, 20)).toBe("2,2");
    expect(sparklinePoints([0], 100, 20)).toBe("2,18");
  });
});
