import { describe, expect, test } from "bun:test";
import type { DailyPoint } from "@kazoeru/shared/contract";
import { fillDays, formatChange, percentChange } from "./series";

const NOW = Date.UTC(2026, 11, 3, 15, 0, 0);

describe("fillDays", () => {
  test("pads gaps with zeros and keeps order", () => {
    const rows: DailyPoint[] = [
      { day: "2026-12-01", views: 4, visitors: 2 },
      { day: "2026-12-03", views: 9, visitors: 5 },
    ];

    expect(fillDays(rows, 3, NOW)).toEqual([
      { day: "2026-12-01", views: 4, visitors: 2 },
      { day: "2026-12-02", views: 0, visitors: 0 },
      { day: "2026-12-03", views: 9, visitors: 5 },
    ]);
  });

  test("with no rows returns days zero points ending on the UTC day of now", () => {
    const series = fillDays([], 7, NOW);

    expect(series).toHaveLength(7);
    expect(series.every((point) => point.views === 0 && point.visitors === 0)).toBe(true);
    expect(series[0]?.day).toBe("2026-11-27");
    expect(series.at(-1)?.day).toBe("2026-12-03");
  });

  test("passes existing rows through unchanged", () => {
    const rows: DailyPoint[] = [
      { day: "2026-12-02", views: 1, visitors: 1 },
      { day: "2026-12-03", views: 7, visitors: 3 },
    ];

    expect(fillDays(rows, 2, NOW)).toEqual(rows);
  });
});

describe("percentChange", () => {
  test("reports the change against the previous value", () => {
    expect(percentChange(150, 100)).toBe(50);
    expect(percentChange(0, 100)).toBe(-100);
    expect(percentChange(1, 3)).toBe(-67);
  });

  test("is null when there is no previous value to compare with", () => {
    expect(percentChange(5, 0)).toBeNull();
  });
});

describe("formatChange", () => {
  test("signs positive changes and leaves negative ones with their minus", () => {
    expect(formatChange(50)).toBe("+50%");
    expect(formatChange(-100)).toBe("-100%");
    expect(formatChange(0)).toBe("0%");
  });

  test("passes null through", () => {
    expect(formatChange(null)).toBeNull();
  });
});
