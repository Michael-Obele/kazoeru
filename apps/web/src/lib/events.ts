/** Splits event rows into `tool:*` names and the rest. Order inside each group is the input order. */
export function groupTools<T extends { name: string }>(rows: T[]): { tools: T[]; other: T[] } {
  const tools: T[] = [];
  const other: T[] = [];
  for (const row of rows) {
    (row.name.startsWith("tool:") ? tools : other).push(row);
  }
  return { tools, other };
}

export type PropValue = { value: string; n: number };
export type PropShape = { prop: string; total: number; values: PropValue[] };

/**
 * One `(prop, value)` count from the props query. `total` is the prop's count over every value,
 * not only the values the query kept, so a prop ranks by its real size.
 */
export type PropRow = { prop: string; value: string; n: number; total?: number };

/**
 * Groups `(prop, value, n)` rows into one entry per prop key. Props sort by total count, then
 * name. Values sort by count, then value. Only the top `keyLimit` props and `valueLimit` values remain.
 * A prop's total is the query's `total` when given, otherwise the sum of its rows.
 */
export function shapeProps(rows: PropRow[], keyLimit = 5, valueLimit = 5): PropShape[] {
  const byProp = new Map<
    string,
    { total: number | undefined; sum: number; values: Map<string, number> }
  >();
  for (const row of rows) {
    let shape = byProp.get(row.prop);
    if (!shape) {
      shape = { total: undefined, sum: 0, values: new Map() };
      byProp.set(row.prop, shape);
    }
    shape.total ??= row.total;
    shape.sum += row.n;
    shape.values.set(row.value, (shape.values.get(row.value) ?? 0) + row.n);
  }

  return [...byProp]
    .map(([prop, shape]) => ({
      prop,
      total: shape.total ?? shape.sum,
      values: [...shape.values].map(([value, n]) => ({ value, n })),
    }))
    .sort((a, b) => b.total - a.total || compareText(a.prop, b.prop))
    .slice(0, keyLimit)
    .map((shape) => ({
      prop: shape.prop,
      total: shape.total,
      values: shape.values
        .sort((a, b) => b.n - a.n || compareText(a.value, b.value))
        .slice(0, valueLimit),
    }));
}

/** Display label for a prop value. An empty value has no text, so it gets a visible word. */
export const EMPTY_VALUE_LABEL = "(empty)";

/**
 * Bar rows for one prop. `key` is the raw value, so `""` and a literal `"(empty)"` stay distinct
 * even though both display the same label. Values within one prop are unique (see `shapeProps`).
 */
export function propBarRows(values: PropValue[]): { key: string; name: string; views: number }[] {
  return values.map((item) => ({
    key: item.value,
    name: item.value === "" ? EMPTY_VALUE_LABEL : item.value,
    views: item.n,
  }));
}

/**
 * The event name the props panel shows. It must be one the page lists, which stops a crafted query
 * string from probing other names. Longer than `max` characters is refused outright.
 */
export function pickSelected(raw: string | null, names: string[], max = 300): string | null {
  if (raw === null || raw === "" || raw.length > max) return null;
  return names.includes(raw) ? raw : null;
}

/** Truncates to at most `max` characters, ending in a single `...` when it cuts. */
export function shortText(value: string, max = 120): string {
  // Code points, not UTF-16 units: a cut must never split a surrogate pair such as an emoji.
  const chars = Array.from(value);
  if (chars.length <= max) return value;
  if (max <= 3) return chars.slice(0, max).join("");
  return `${chars.slice(0, max - 3).join("")}...`;
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
