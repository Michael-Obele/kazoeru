import { describe, expect, test } from "bun:test";
import { sparklineLabel, sparklinePoints } from "./sparkline";

describe("sparklineLabel", () => {
  test("names the site, the window and the peak day", () => {
    expect(sparklineLabel("Souk", [0, 4, 11, 2])).toBe(
      "Souk: visitors per day over the last 14 days, peak 11",
    );
  });

  test("an empty series has a peak of 0", () => {
    expect(sparklineLabel("Souk", [])).toBe("Souk: visitors per day over the last 14 days, peak 0");
  });
});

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
