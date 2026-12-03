import type { SiteKind, SiteRow } from "@kazoeru/shared/contract";
import { percentChange } from "./series";
import { TREND_PCT, verdictOf } from "./verdict";

export const SORT_KEYS = ["visitors30", "visitors7", "name", "lastSeen"] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export const SITE_KINDS: readonly SiteKind[] = ["site", "app", "mcp", "cli", "other"];

const DEFAULT_SORT: SortKey = "visitors30";

/** Reads `?sort=`. Anything unknown falls back to the default, so a hand-typed URL never breaks the table. */
export function parseSort(value: string | null): SortKey {
  return SORT_KEYS.find((key) => key === value) ?? DEFAULT_SORT;
}

/** Reads `?kind=`. Only the five kinds pass; anything else means "all kinds". */
export function parseKind(value: string | null): SiteKind | null {
  return SITE_KINDS.find((kind) => kind === value) ?? null;
}

function compareByName(a: SiteRow, b: SiteRow): number {
  return (
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" }) || a.key.localeCompare(b.key)
  );
}

function compareByVisitors(pick: (row: SiteRow) => number) {
  return (a: SiteRow, b: SiteRow) => pick(b) - pick(a) || compareByName(a, b);
}

function compareByLastSeen(a: SiteRow, b: SiteRow): number {
  if (a.lastSeen === null && b.lastSeen === null) return compareByName(a, b);
  if (a.lastSeen === null) return 1;
  if (b.lastSeen === null) return -1;
  return Date.parse(b.lastSeen) - Date.parse(a.lastSeen) || compareByName(a, b);
}

const COMPARATORS: Record<SortKey, (a: SiteRow, b: SiteRow) => number> = {
  visitors30: compareByVisitors((row) => row.visitors30),
  visitors7: compareByVisitors((row) => row.visitors7),
  name: compareByName,
  lastSeen: compareByLastSeen,
};

/** Returns a sorted copy. The input array is left as it was. */
export function sortSites(rows: SiteRow[], key: SortKey): SiteRow[] {
  return [...rows].sort(COMPARATORS[key]);
}

/** Keeps the rows of one kind, or every row when `kind` is null. */
export function filterKind(rows: SiteRow[], kind: SiteKind | null): SiteRow[] {
  return kind === null ? [...rows] : rows.filter((row) => row.kind === kind);
}

/**
 * Sites that lost their audience: they had visitors in the window before, and now they are either
 * dead or down by at least TREND_PCT. The percentage check catches a sharp drop that still sits
 * under the quiet threshold. A site with no previous window is new, not declining, so it is never
 * flagged.
 */
export function needsAttention(rows: SiteRow[]): SiteRow[] {
  return rows.filter((row) => {
    if (row.previous30 <= 0) return false;
    if (verdictOf(row) === "dead") return true;
    const change = percentChange(row.visitors30, row.previous30);
    return change !== null && change <= -TREND_PCT;
  });
}

/** Builds a portfolio URL. Default values are left out so the plain page keeps a clean address. */
export function portfolioHref(sort: SortKey, kind: SiteKind | null, base = "/"): string {
  const params = new URLSearchParams();
  if (sort !== DEFAULT_SORT) params.set("sort", sort);
  if (kind !== null) params.set("kind", kind);
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}
