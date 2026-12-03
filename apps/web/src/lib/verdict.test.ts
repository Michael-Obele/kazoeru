import { describe, expect, test } from "bun:test";
import {
  QUIET_BELOW,
  TREND_PCT,
  VERDICT_HINT,
  VERDICT_LABEL,
  type Verdict,
  verdictOf,
} from "./verdict";

const SEEN = "2026-12-03T15:00:00.000Z";

function site(visitors30: number, previous30: number, lastSeen: string | null = SEEN) {
  return { visitors30, previous30, lastSeen };
}

describe("verdictOf", () => {
  test("never when no human visit has ever been recorded, even with counts", () => {
    expect(verdictOf(site(0, 0, null))).toBe("never");
    expect(verdictOf(site(50, 40, null))).toBe("never");
  });

  test("dead when nobody visited in 30 days but a visit was seen before", () => {
    expect(verdictOf(site(0, 0))).toBe("dead");
    expect(verdictOf(site(0, 30))).toBe("dead");
  });

  test("quiet below the threshold, and 10 visitors is no longer quiet", () => {
    expect(QUIET_BELOW).toBe(10);
    expect(verdictOf(site(1, 0))).toBe("quiet");
    expect(verdictOf(site(9, 0))).toBe("quiet");
    expect(verdictOf(site(10, 0))).toBe("active");
  });

  test("growing at +25 percent or more", () => {
    expect(verdictOf(site(125, 100))).toBe("growing");
  });

  test("active just under +25 percent", () => {
    expect(verdictOf(site(124, 100))).toBe("active");
  });

  test("shrinking at -25 percent or more", () => {
    expect(verdictOf(site(75, 100))).toBe("shrinking");
  });

  test("active just over -25 percent", () => {
    expect(verdictOf(site(76, 100))).toBe("active");
  });

  test("active when there is no previous window to compare with (anonymous viewer case)", () => {
    expect(verdictOf(site(50, 0))).toBe("active");
  });

  test("quiet wins over growing: a small site that tripled is still quiet", () => {
    expect(verdictOf(site(5, 1))).toBe("quiet");
  });

  test("quiet wins over shrinking: 9 visitors down from 500 is still quiet", () => {
    expect(verdictOf(site(9, 500))).toBe("quiet");
  });
});

describe("labels and hints", () => {
  const verdicts: Verdict[] = ["never", "dead", "quiet", "active", "growing", "shrinking"];

  test("every verdict has a non-empty label and hint", () => {
    for (const verdict of verdicts) {
      expect(VERDICT_LABEL[verdict].length).toBeGreaterThan(0);
      expect(VERDICT_HINT[verdict].length).toBeGreaterThan(0);
    }
  });

  test("the quiet hint states the QUIET_BELOW threshold", () => {
    expect(VERDICT_HINT.quiet).toContain(String(QUIET_BELOW));
  });

  test("the growing and shrinking hints state the TREND_PCT threshold", () => {
    expect(VERDICT_HINT.growing).toContain(String(TREND_PCT));
    expect(VERDICT_HINT.shrinking).toContain(String(TREND_PCT));
  });

  test("the record keys match the verdict union exactly", () => {
    expect(Object.keys(VERDICT_LABEL).sort()).toEqual([...verdicts].sort());
    expect(Object.keys(VERDICT_HINT).sort()).toEqual([...verdicts].sort());
  });
});
