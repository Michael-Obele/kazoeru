import { describe, expect, test } from "bun:test";
import type { DailyPoint } from "@kazoeru/shared/contract";
import {
  countLabel,
  dateOnly,
  fillDays,
  formatChange,
  percentChange,
  relativeTime,
  stamp,
} from "./series";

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

describe("relativeTime", () => {
  const NOW_MS = Date.UTC(2026, 11, 3, 12, 0, 0);
  const ago = (ms: number) => new Date(NOW_MS - ms).toISOString();
  const MIN = 60_000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;

  test("null means the property was never seen", () => {
    expect(relativeTime(null, NOW_MS)).toBe("never");
  });

  test("an unparseable timestamp says unknown instead of throwing", () => {
    expect(relativeTime("not a date", NOW_MS)).toBe("unknown");
    expect(relativeTime("", NOW_MS)).toBe("unknown");
  });

  test("a timestamp more than five minutes ahead says in the future", () => {
    expect(relativeTime(new Date(NOW_MS + 6 * MIN).toISOString(), NOW_MS)).toBe("in the future");
    expect(relativeTime(new Date(NOW_MS + HOUR).toISOString(), NOW_MS)).toBe("in the future");
  });

  test("up to five minutes ahead still counts as just now", () => {
    expect(relativeTime(new Date(NOW_MS + 5 * MIN).toISOString(), NOW_MS)).toBe("just now");
  });

  test("under a minute says just now, including a timestamp in the future", () => {
    expect(relativeTime(ago(0), NOW_MS)).toBe("just now");
    expect(relativeTime(ago(59_999), NOW_MS)).toBe("just now");
    expect(relativeTime(new Date(NOW_MS + MIN).toISOString(), NOW_MS)).toBe("just now");
  });

  test("minutes use the singular for one", () => {
    expect(relativeTime(ago(MIN), NOW_MS)).toBe("1 minute ago");
    expect(relativeTime(ago(5 * MIN + 30_000), NOW_MS)).toBe("5 minutes ago");
    expect(relativeTime(ago(59 * MIN), NOW_MS)).toBe("59 minutes ago");
  });

  test("hours use the singular for one", () => {
    expect(relativeTime(ago(HOUR), NOW_MS)).toBe("1 hour ago");
    expect(relativeTime(ago(23 * HOUR), NOW_MS)).toBe("23 hours ago");
  });

  test("days run up to thirty, with the singular for one", () => {
    expect(relativeTime(ago(DAY), NOW_MS)).toBe("1 day ago");
    expect(relativeTime(ago(2 * DAY), NOW_MS)).toBe("2 days ago");
    expect(relativeTime(ago(30 * DAY), NOW_MS)).toBe("30 days ago");
  });

  test("beyond thirty days the card shows the ISO date", () => {
    expect(relativeTime(ago(31 * DAY), NOW_MS)).toBe("2026-11-02");
  });
});

describe("countLabel", () => {
  test("pairs a count with its plural unit, adding s to the singular by default", () => {
    expect(countLabel(17, "event")).toBe("17 events");
    expect(countLabel(0, "view")).toBe("0 views");
  });

  test("uses the singular for exactly one", () => {
    expect(countLabel(1, "event")).toBe("1 event");
    expect(countLabel(1, "view")).toBe("1 view");
  });

  test("takes an explicit plural when adding s is wrong", () => {
    expect(countLabel(1, "child", "children")).toBe("1 child");
    expect(countLabel(3, "child", "children")).toBe("3 children");
  });
});

describe("dateOnly", () => {
  test("keeps the UTC date of an ISO timestamp", () => {
    expect(dateOnly("2026-12-03T10:00:00.000Z")).toBe("2026-12-03");
  });

  test("says never for a missing timestamp", () => {
    expect(dateOnly(null)).toBe("never");
    expect(dateOnly("")).toBe("never");
  });
});

describe("stamp", () => {
  const ISO = "2026-12-03T10:05:09.123Z";

  test("shows the UTC date and minute, with the T swapped for a space", () => {
    expect(stamp(ISO)).toBe("2026-12-03 10:05");
  });

  test("adds the seconds when asked", () => {
    expect(stamp(ISO, true)).toBe("2026-12-03 10:05:09");
  });
});
