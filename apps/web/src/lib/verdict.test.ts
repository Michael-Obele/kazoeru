import { describe, expect, test } from "bun:test";
import {
  NEEDS_ATTENTION,
  QUIET_BELOW,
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
});

describe("NEEDS_ATTENTION", () => {
  test("holds dead and shrinking and nothing else", () => {
    expect([...NEEDS_ATTENTION].sort()).toEqual(["dead", "shrinking"]);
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

  test("the record keys match the verdict union exactly", () => {
    expect(Object.keys(VERDICT_LABEL).sort()).toEqual([...verdicts].sort());
    expect(Object.keys(VERDICT_HINT).sort()).toEqual([...verdicts].sort());
  });
});
