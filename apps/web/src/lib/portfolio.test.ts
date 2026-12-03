import { describe, expect, test } from "bun:test";
import type { SiteKind, SiteRow } from "@kazoeru/shared/contract";
import {
  filterKind,
  needsAttention,
  parseKind,
  parseSort,
  portfolioHref,
  SORT_KEYS,
  sortSites,
} from "./portfolio";

function row(name: string, overrides: Partial<SiteRow> = {}): SiteRow {
  return {
    key: name.toLowerCase().replaceAll(" ", "-"),
    name,
    kind: "site",
    public: true,
    visitors1: 0,
    visitors7: 0,
    visitors30: 0,
    previous30: 0,
    lastSeen: "2026-12-03T10:00:00.000Z",
    ...overrides,
  };
}

const names = (rows: SiteRow[]) => rows.map((site) => site.name);

describe("parseSort", () => {
  test("accepts every known key", () => {
    for (const key of SORT_KEYS) expect(parseSort(key)).toBe(key);
  });

  test("falls back to visitors30 for unknown or missing values", () => {
    expect(parseSort(null)).toBe("visitors30");
    expect(parseSort("")).toBe("visitors30");
    expect(parseSort("Name")).toBe("visitors30");
    expect(parseSort("__proto__")).toBe("visitors30");
  });
});

describe("parseKind", () => {
  test("accepts the five kinds only", () => {
    for (const kind of ["site", "app", "mcp", "cli", "other"] as const) {
      expect(parseKind(kind)).toBe(kind);
    }
    expect(parseKind("desktop")).toBeNull();
    expect(parseKind("")).toBeNull();
    expect(parseKind(null)).toBeNull();
  });
});

describe("sortSites", () => {
  const rows = [
    row("Beta", { visitors30: 5, visitors7: 1, lastSeen: "2026-12-01T00:00:00.000Z" }),
    row("alpha", { visitors30: 20, visitors7: 3, lastSeen: "2026-12-03T00:00:00.000Z" }),
    row("Gamma", { visitors30: 5, visitors7: 9, lastSeen: null }),
  ];

  test("visitors30 descending, ties broken by name", () => {
    expect(names(sortSites(rows, "visitors30"))).toEqual(["alpha", "Beta", "Gamma"]);
  });

  test("visitors7 descending", () => {
    expect(names(sortSites(rows, "visitors7"))).toEqual(["Gamma", "alpha", "Beta"]);
  });

  test("name ascending, case-insensitive", () => {
    expect(names(sortSites(rows, "name"))).toEqual(["alpha", "Beta", "Gamma"]);
  });

  test("lastSeen most recent first, with null last", () => {
    expect(names(sortSites(rows, "lastSeen"))).toEqual(["alpha", "Beta", "Gamma"]);
  });

  test("lastSeen ties with null are ordered by name", () => {
    const pair = [row("Zed", { lastSeen: null }), row("Amy", { lastSeen: null })];
    expect(names(sortSites(pair, "lastSeen"))).toEqual(["Amy", "Zed"]);
  });

  test("does not mutate the input", () => {
    const before = names(rows);
    sortSites(rows, "name");
    expect(names(rows)).toEqual(before);
  });
});

describe("filterKind", () => {
  const rows = [row("A", { kind: "site" }), row("B", { kind: "app" }), row("C", { kind: "site" })];

  test("null keeps every row", () => {
    expect(filterKind(rows, null)).toHaveLength(3);
  });

  test("keeps only rows of the requested kind, without mutating", () => {
    const kind: SiteKind = "site";
    expect(names(filterKind(rows, kind))).toEqual(["A", "C"]);
    expect(rows).toHaveLength(3);
  });
});

describe("needsAttention", () => {
  test("lists dead and shrinking sites that had visitors in the previous window", () => {
    const rows = [
      row("Dead before", { visitors30: 0, previous30: 4 }),
      row("Dead never", { visitors30: 0, previous30: 0 }),
      row("Shrinking", { visitors30: 10, previous30: 40 }),
      row("Steady", { visitors30: 30, previous30: 30 }),
      row("Growing", { visitors30: 90, previous30: 30 }),
    ];

    expect(names(needsAttention(rows))).toEqual(["Dead before", "Shrinking"]);
  });

  test("a shrinking site with no previous window is not flagged", () => {
    expect(needsAttention([row("New", { visitors30: 5, previous30: 0 })])).toEqual([]);
  });

  test("flags a sharp drop that stays under the quiet threshold", () => {
    expect(names(needsAttention([row("Sharp", { visitors30: 9, previous30: 500 })]))).toEqual([
      "Sharp",
    ]);
  });

  test("does not flag a site with no previous window, even when it is quiet", () => {
    expect(needsAttention([row("Fresh", { visitors30: 9, previous30: 0 })])).toEqual([]);
  });

  test("does not flag a drop smaller than the trend threshold", () => {
    expect(needsAttention([row("Dip", { visitors30: 50, previous30: 60 })])).toEqual([]);
  });

  test("flags a dead site that had visitors in the previous window", () => {
    expect(names(needsAttention([row("Gone", { visitors30: 0, previous30: 3 })]))).toEqual([
      "Gone",
    ]);
  });

  test("does not flag a dead site with no previous window", () => {
    expect(needsAttention([row("Never", { visitors30: 0, previous30: 0 })])).toEqual([]);
  });

  test("does not flag a growing site", () => {
    expect(needsAttention([row("Rising", { visitors30: 90, previous30: 30 })])).toEqual([]);
  });
});

describe("portfolioHref", () => {
  test("default sort and no kind give only the base", () => {
    expect(portfolioHref("visitors30", null)).toBe("/");
    expect(portfolioHref("visitors30", null, "/base")).toBe("/base");
  });

  test("keeps non default parameters only", () => {
    expect(portfolioHref("name", null)).toBe("/?sort=name");
    expect(portfolioHref("visitors30", "app")).toBe("/?kind=app");
    expect(portfolioHref("lastSeen", "mcp", "/base")).toBe("/base?sort=lastSeen&kind=mcp");
  });
});
