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
 * Groups raw `(prop, value, n)` rows into one entry per prop key. Props sort by total count, then
 * name. Values sort by count, then value. Only the top `keyLimit` props and `valueLimit` values remain.
 */
export function shapeProps(
  rows: { prop: string; value: string; n: number }[],
  keyLimit = 5,
  valueLimit = 5,
): PropShape[] {
  const byProp = new Map<string, PropShape>();
  for (const row of rows) {
    let shape = byProp.get(row.prop);
    if (!shape) {
      shape = { prop: row.prop, total: 0, values: [] };
      byProp.set(row.prop, shape);
    }
    shape.total += row.n;
    shape.values.push({ value: row.value, n: row.n });
  }

  return [...byProp.values()]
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

/** Truncates to at most `max` characters, ending in a single `...` when it cuts. */
export function shortText(value: string, max = 120): string {
  if (value.length <= max) return value;
  if (max <= 3) return value.slice(0, max);
  return `${value.slice(0, max - 3)}...`;
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
