import * as v from "valibot";

export const MAX_REFERRER = 500;
export const MAX_PROPS_JSON = 2000;

export const DAY_MS = 86_400_000;
export const SESSION_MS = 1_800_000;

export const CollectPayload = v.object({
  /** site key */
  k: v.pipe(v.string(), v.minLength(1), v.maxLength(64)),
  /** pageview | event */
  t: v.optional(v.picklist(["pageview", "event"]), "pageview"),
  /** path for a pageview, event name for an event */
  n: v.pipe(v.string(), v.minLength(1), v.maxLength(300)),
  r: v.optional(v.string(), ""),
  p: v.optional(v.record(v.string(), v.unknown())),
});

/** True when the props object serialises past MAX_PROPS_JSON, so the Worker can answer 413. */
export function propsTooLarge(props: Record<string, unknown> | undefined): boolean {
  return props ? JSON.stringify(props).length > MAX_PROPS_JSON : false;
}

export type SiteKind = "site" | "app" | "mcp" | "cli" | "other";
export type EventKind = "pageview" | "event";

export interface SiteRow {
  key: string;
  name: string;
  kind: SiteKind;
  public: boolean;
  visitors1: number;
  visitors7: number;
  visitors30: number;
  previous30: number;
  lastSeen: string | null;
}

export interface DailyPoint {
  day: string;
  views: number;
  visitors: number;
}

export interface TopRow {
  name: string;
  views: number;
  visitors: number;
}

export interface ReferrerRow {
  referrer: string;
  views: number;
}
