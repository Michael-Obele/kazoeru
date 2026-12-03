import type { SiteRow } from "@kazoeru/shared/contract";
import { percentChange } from "./series";

export const QUIET_BELOW = 10;
export const TREND_PCT = 25;

export type Verdict = "never" | "dead" | "quiet" | "active" | "growing" | "shrinking";

type Counts = Pick<SiteRow, "visitors30" | "previous30" | "lastSeen">;

/**
 * One word for "is anyone using this?". `previous30` is 0 for anonymous viewers (the
 * previous window is admin only), so they can only ever see never, dead, quiet or active.
 */
export function verdictOf(site: Counts): Verdict {
  if (site.lastSeen === null) return "never";
  if (site.visitors30 === 0) return "dead";
  if (site.visitors30 < QUIET_BELOW) return "quiet";
  const change = percentChange(site.visitors30, site.previous30);
  if (change !== null && change >= TREND_PCT) return "growing";
  if (change !== null && change <= -TREND_PCT) return "shrinking";
  return "active";
}

export const VERDICT_LABEL: Record<Verdict, string> = {
  never: "No data yet",
  dead: "Dead",
  quiet: "Quiet",
  active: "Active",
  growing: "Growing",
  shrinking: "Shrinking",
};

export const VERDICT_HINT: Record<Verdict, string> = {
  never: "No human visit has ever been recorded",
  dead: "No human visitor in 30 days",
  quiet: "Fewer than 10 human visitors in 30 days",
  active: "Steady human traffic over 30 days",
  growing: "30 day visitors are up 25% or more on the 30 days before",
  shrinking: "30 day visitors are down 25% or more on the 30 days before",
};

/** Verdicts that need the owner's attention. */
export const NEEDS_ATTENTION: ReadonlySet<Verdict> = new Set<Verdict>(["dead", "shrinking"]);
