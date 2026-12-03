import { describe, expect, test } from "bun:test";
import { groupTools, pickSelected, propBarRows, shapeProps, shortText } from "./events";

describe("groupTools", () => {
  test("splits tool: names from the rest and keeps order", () => {
    const rows = [
      { name: "tool:search", views: 3 },
      { name: "signup", views: 2 },
      { name: "tool:qr-code", views: 1 },
      { name: "export", views: 4 },
    ];

    expect(groupTools(rows)).toEqual({
      tools: [
        { name: "tool:search", views: 3 },
        { name: "tool:qr-code", views: 1 },
      ],
      other: [
        { name: "signup", views: 2 },
        { name: "export", views: 4 },
      ],
    });
  });

  test("only a leading tool: prefix counts", () => {
    const { tools, other } = groupTools([{ name: "not tool:x" }, { name: "tool" }]);

    expect(tools).toEqual([]);
    expect(other).toEqual([{ name: "not tool:x" }, { name: "tool" }]);
  });

  test("empty input gives two empty groups", () => {
    expect(groupTools([])).toEqual({ tools: [], other: [] });
  });
});

describe("shapeProps", () => {
  test("sums each prop, sorts props by total then name, and values by count then value", () => {
    const rows = [
      { prop: "plan", value: "pro", n: 2 },
      { prop: "plan", value: "free", n: 5 },
      { prop: "plan", value: "team", n: 2 },
      { prop: "lang", value: "en", n: 4 },
      { prop: "lang", value: "de", n: 4 },
      { prop: "app", value: "web", n: 3 },
    ];

    expect(shapeProps(rows)).toEqual([
      {
        prop: "plan",
        total: 9,
        values: [
          { value: "free", n: 5 },
          { value: "pro", n: 2 },
          { value: "team", n: 2 },
        ],
      },
      {
        prop: "lang",
        total: 8,
        values: [
          { value: "de", n: 4 },
          { value: "en", n: 4 },
        ],
      },
      { prop: "app", total: 3, values: [{ value: "web", n: 3 }] },
    ]);
  });

  test("ties between props with equal totals fall back to the prop name", () => {
    const shaped = shapeProps([
      { prop: "zeta", value: "a", n: 1 },
      { prop: "alpha", value: "a", n: 1 },
    ]);

    expect(shaped.map((row) => row.prop)).toEqual(["alpha", "zeta"]);
  });

  test("keeps the first keyLimit props and valueLimit values, in order, and drops the rest", () => {
    const rows = [
      { prop: "a", value: "x", n: 9 },
      { prop: "a", value: "y", n: 8 },
      { prop: "a", value: "z", n: 7 },
      { prop: "b", value: "x", n: 5 },
      { prop: "b", value: "y", n: 4 },
      { prop: "c", value: "x", n: 1 },
    ];

    expect(shapeProps(rows, 2, 2)).toEqual([
      {
        prop: "a",
        total: 24,
        values: [
          { value: "x", n: 9 },
          { value: "y", n: 8 },
        ],
      },
      {
        prop: "b",
        total: 9,
        values: [
          { value: "x", n: 5 },
          { value: "y", n: 4 },
        ],
      },
    ]);
  });

  test("a limit larger than the data keeps everything", () => {
    const shaped = shapeProps([{ prop: "k", value: "v", n: 1 }], 5, 5);

    expect(shaped).toEqual([{ prop: "k", total: 1, values: [{ value: "v", n: 1 }] }]);
  });

  test("empty input gives an empty list", () => {
    expect(shapeProps([])).toEqual([]);
  });

  test("ranks props by the total the query reports, even when the kept values are small", () => {
    // The query keeps only the top values per prop, so the rows here undercount `busy`.
    const shaped = shapeProps(
      [
        { prop: "busy", value: "x", n: 1, total: 50 },
        { prop: "plan", value: "pro", n: 3, total: 3 },
      ],
      1,
      5,
    );

    expect(shaped.map((row) => [row.prop, row.total])).toEqual([["busy", 50]]);
  });

  test("the total reported by the query survives a shortened value list", () => {
    const shaped = shapeProps([{ prop: "busy", value: "x", n: 2, total: 40 }], 5, 5);

    expect(shaped).toEqual([{ prop: "busy", total: 40, values: [{ value: "x", n: 2 }] }]);
  });

  test("merges repeated (prop, value) rows so each value appears once", () => {
    const shaped = shapeProps([
      { prop: "plan", value: "pro", n: 2 },
      { prop: "plan", value: "pro", n: 3 },
    ]);

    expect(shaped).toEqual([{ prop: "plan", total: 5, values: [{ value: "pro", n: 5 }] }]);
  });
});

describe("propBarRows", () => {
  test("an empty value is labelled (empty) but keeps the raw value as its key", () => {
    const rows = propBarRows([
      { value: "", n: 2 },
      { value: "(empty)", n: 1 },
    ]);

    expect(rows).toEqual([
      { key: "", name: "(empty)", views: 2 },
      { key: "(empty)", name: "(empty)", views: 1 },
    ]);
    expect(new Set(rows.map((row) => row.key)).size).toBe(2);
  });

  test("keeps the count as views and the value as the display name for ordinary values", () => {
    expect(propBarRows([{ value: "pro", n: 4 }])).toEqual([{ key: "pro", name: "pro", views: 4 }]);
  });
});

describe("pickSelected", () => {
  const names = ["signup", "tool:search"];

  test("null when the query string is absent", () => {
    expect(pickSelected(null, names)).toBeNull();
  });

  test("null when the query string is empty", () => {
    expect(pickSelected("", names)).toBeNull();
  });

  test("null for a name longer than 300 characters", () => {
    expect(pickSelected("a".repeat(301), ["a".repeat(301)])).toBeNull();
  });

  test("null for a name the page does not list", () => {
    expect(pickSelected("admin-export", names)).toBeNull();
  });

  test("returns the name when the page lists it", () => {
    expect(pickSelected("tool:search", names)).toBe("tool:search");
  });

  test("accepts a name of exactly 300 characters when it is listed", () => {
    const long = "b".repeat(300);
    expect(pickSelected(long, [long])).toBe(long);
  });
});

describe("shortText", () => {
  test("returns a value at exactly the limit unchanged", () => {
    const value = "a".repeat(120);

    expect(shortText(value)).toBe(value);
    expect(shortText(value)).toHaveLength(120);
  });

  test("truncates a 130 character value to 120 characters ending in a single ellipsis", () => {
    const value = "b".repeat(130);
    const out = shortText(value);

    expect(out).toHaveLength(120);
    expect(out.endsWith("...")).toBe(true);
    expect(out.endsWith("....")).toBe(false);
    expect(out).toBe(`${"b".repeat(117)}...`);
  });

  test("respects a custom max", () => {
    expect(shortText("abcdefghij", 6)).toBe("abc...");
    expect(shortText("abcdef", 6)).toBe("abcdef");
  });

  test("empty input stays empty", () => {
    expect(shortText("")).toBe("");
  });

  test("counts code points, so an emoji is never cut in half", () => {
    const value = "😀".repeat(130);
    const out = shortText(value);

    expect(Array.from(out)).toHaveLength(120);
    expect(out).toBe(`${"😀".repeat(117)}...`);
    expect(hasLoneSurrogate(out)).toBe(false);
  });

  test("a cut that lands on a surrogate pair leaves no lone surrogate", () => {
    // The pair starts at code unit 116, which a UTF-16 slice would split.
    const value = `${"a".repeat(116)}😀${"b".repeat(10)}`;
    const out = shortText(value);

    expect(hasLoneSurrogate(out)).toBe(false);
    expect(Array.from(out)).toHaveLength(120);
  });
});

function hasLoneSurrogate(text: string): boolean {
  return /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(text);
}
