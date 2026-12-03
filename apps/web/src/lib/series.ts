import { DAY_MS, type DailyPoint } from "@kazoeru/shared/contract";

/**
 * Lays rows out as exactly `days` points, oldest first, one per UTC day ending on the UTC day of `now`.
 * A day with no row becomes a zero point, so a chart never has a hole.
 */
export function fillDays(rows: DailyPoint[], days: number, now: number = Date.now()): DailyPoint[] {
  const found = new Map(rows.map((row) => [row.day, row]));
  const series: DailyPoint[] = [];

  for (let back = days - 1; back >= 0; back--) {
    const key = new Date(now - back * DAY_MS).toISOString().slice(0, 10);
    const row = found.get(key);
    series.push({ day: key, views: row?.views ?? 0, visitors: row?.visitors ?? 0 });
  }

  return series;
}

/** Percentage change from `previous` to `current`, rounded; null when there is no base to compare with. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/** Renders a percentage change with an explicit plus sign for gains. */
export function formatChange(pct: number | null): string | null {
  if (pct === null) return null;
  return `${pct > 0 ? "+" : ""}${pct}%`;
}
