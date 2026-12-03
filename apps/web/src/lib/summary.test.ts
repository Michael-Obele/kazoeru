import { describe, expect, test } from "bun:test";
import { trendSummary } from "./summary";

const DAYS = [
  { day: "2026-11-30", visitors: 2 },
  { day: "2026-12-01", visitors: 7 },
  { day: "2026-12-02", visitors: 7 },
  { day: "2026-12-03", visitors: 1 },
];

describe("trendSummary", () => {
  test("admin with a previous window that grew says up by the rounded percentage", () => {
    const text = trendSummary({
      visitors30: 112,
      previous30: 100,
      days: 30,
      series: DAYS,
      admin: true,
    });

    expect(text).toBe(
      "Visitors are up 12% on the previous 30 days. In the last 30 days the peak was 7 visitors on 2026-12-01.",
    );
  });

  test("admin with a previous window that shrank says down with an absolute percentage", () => {
    const text = trendSummary({
      visitors30: 60,
      previous30: 100,
      days: 30,
      series: DAYS,
      admin: true,
    });

    expect(text.startsWith("Visitors are down 40% on the previous 30 days.")).toBe(true);
    expect(text).not.toContain("-40");
  });

  test("admin with an unchanged count says the visitors are about the same", () => {
    const text = trendSummary({
      visitors30: 50,
      previous30: 50,
      days: 30,
      series: DAYS,
      admin: true,
    });

    expect(text.startsWith("Visitors are about the same as the previous 30 days.")).toBe(true);
    expect(text).not.toContain("flat");
  });

  test("a change that rounds to zero says about the same, not up or down", () => {
    const text = trendSummary({
      visitors30: 1000,
      previous30: 1001,
      days: 30,
      series: DAYS,
      admin: true,
    });

    expect(text.startsWith("Visitors are about the same as the previous 30 days.")).toBe(true);
    expect(text).not.toContain("down");
  });

  test("admin with no earlier data says there is nothing to compare with", () => {
    const text = trendSummary({
      visitors30: 12,
      previous30: 0,
      days: 30,
      series: DAYS,
      admin: true,
    });

    expect(text.startsWith("No earlier data to compare with.")).toBe(true);
    expect(text).not.toContain("up");
  });

  test("a series of only zeros says there were no visitors in the window", () => {
    const zeros = [
      { day: "2026-12-02", visitors: 0 },
      { day: "2026-12-03", visitors: 0 },
    ];
    const text = trendSummary({
      visitors30: 0,
      previous30: 0,
      days: 7,
      series: zeros,
      admin: true,
    });

    expect(text).toBe(
      "No earlier data to compare with. There were no visitors in the last 7 days.",
    );
  });

  test("an empty series counts as no visitors", () => {
    const text = trendSummary({ visitors30: 0, previous30: 0, days: 90, series: [], admin: true });

    expect(text.endsWith("There were no visitors in the last 90 days.")).toBe(true);
  });

  test("the peak names the first day that reached the maximum", () => {
    const text = trendSummary({
      visitors30: 9,
      previous30: 0,
      days: 30,
      series: DAYS,
      admin: true,
    });

    expect(text.endsWith(" In the last 30 days the peak was 7 visitors on 2026-12-01.")).toBe(true);
  });

  test("a single visitor in the window is singular", () => {
    const text = trendSummary({
      visitors30: 1,
      previous30: 0,
      days: 30,
      series: [
        { day: "2026-12-02", visitors: 0 },
        { day: "2026-12-03", visitors: 1 },
      ],
      admin: true,
    });

    expect(text).toBe(
      "No earlier data to compare with. In the last 30 days the peak was 1 visitor on 2026-12-03.",
    );
  });

  test("the peak clause names the selected window, not the 30 day comparison", () => {
    const sevenDays = [
      { day: "2026-11-27", visitors: 3 },
      { day: "2026-11-28", visitors: 3 },
      { day: "2026-11-29", visitors: 2 },
      { day: "2026-11-30", visitors: 2 },
      { day: "2026-12-01", visitors: 7 },
      { day: "2026-12-02", visitors: 4 },
      { day: "2026-12-03", visitors: 1 },
    ];
    const text = trendSummary({
      visitors30: 112,
      previous30: 100,
      days: 7,
      series: sevenDays,
      admin: true,
    });

    expect(text).toBe(
      "Visitors are up 12% on the previous 30 days. In the last 7 days the peak was 7 visitors on 2026-12-01.",
    );
  });

  test("anonymous viewers, who get no series, see only the count", () => {
    const text = trendSummary({
      visitors30: 34,
      previous30: 0,
      days: 30,
      series: null,
      admin: false,
    });

    expect(text).toBe("34 visitors in the last 30 days.");
  });

  test("anonymous viewers with one visitor see the singular", () => {
    const text = trendSummary({
      visitors30: 1,
      previous30: 0,
      days: 30,
      series: null,
      admin: false,
    });

    expect(text).toBe("1 visitor in the last 30 days.");
  });

  test("a null series never shows a trend, even if the viewer is an admin", () => {
    const text = trendSummary({
      visitors30: 34,
      previous30: 20,
      days: 30,
      series: null,
      admin: true,
    });

    expect(text).toBe("34 visitors in the last 30 days.");
  });
});
