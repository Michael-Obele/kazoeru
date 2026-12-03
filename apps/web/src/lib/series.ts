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

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const MAX_RELATIVE_DAYS = 30;
/** Clocks drift, so a timestamp this far ahead of `now` still counts as just now. */
const FUTURE_SLACK_MS = 5 * MINUTE_MS;

/**
 * Plain age of an ISO timestamp, such as "5 minutes ago". Null means never seen. An unparseable
 * timestamp says "unknown", and one more than five minutes ahead says "in the future". Ages beyond
 * thirty days fall back to the UTC date (YYYY-MM-DD).
 */
export function relativeTime(iso: string | null, now: number = Date.now()): string {
  if (iso === null) return "never";

  const at = Date.parse(iso);
  if (Number.isNaN(at)) return "unknown";

  const age = now - at;
  if (age < -FUTURE_SLACK_MS) return "in the future";
  if (age < MINUTE_MS) return "just now";
  if (age < HOUR_MS) return ago(Math.floor(age / MINUTE_MS), "minute");
  if (age < DAY_MS) return ago(Math.floor(age / HOUR_MS), "hour");

  const days = Math.floor(age / DAY_MS);
  if (days <= MAX_RELATIVE_DAYS) return ago(days, "day");
  return new Date(at).toISOString().slice(0, 10);
}

/** A UTC date and minute ("2026-12-03 10:05") from an ISO timestamp; `seconds` adds ":SS". */
export function stamp(iso: string, seconds = false): string {
  return iso.slice(0, seconds ? 19 : 16).replace("T", " ");
}

/** The UTC date (YYYY-MM-DD) of an ISO timestamp, or "never" when there is none. */
export function dateOnly(iso: string | null): string {
  return iso ? iso.slice(0, 10) : "never";
}

function ago(count: number, singular: string): string {
  return `${countLabel(count, singular)} ago`;
}

/** A count with its unit: the singular for one, otherwise the plural. The plural defaults to the singular plus "s". */
export function countLabel(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** Renders a percentage change with an explicit plus sign for gains. */
export function formatChange(pct: number | null): string | null {
  if (pct === null) return null;
  return `${pct > 0 ? "+" : ""}${pct}%`;
}
