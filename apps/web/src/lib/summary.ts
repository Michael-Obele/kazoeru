import { countLabel, percentChange } from "./series";

export type TrendInput = {
  visitors30: number;
  previous30: number;
  days: number;
  series: { day: string; visitors: number }[] | null;
  admin: boolean;
};

/**
 * One plain sentence about the traffic chart. Anonymous viewers have no daily series and no
 * previous window, so they get only the count. Admins also get the change against the previous
 * 30 days and the busiest day in the selected range.
 */
export function trendSummary(input: TrendInput): string {
  const { visitors30, previous30, days, series, admin } = input;

  if (series === null || !admin) {
    return `${countLabel(visitors30, "visitor")} in the last 30 days.`;
  }

  const parts: string[] = [comparison(visitors30, previous30)];

  if (series.every((point) => point.visitors === 0)) {
    parts.push(`There were no visitors in the last ${days} days.`);
  } else {
    let peak = series[0] ?? { day: "", visitors: 0 };
    for (const point of series) {
      if (point.visitors > peak.visitors) peak = point;
    }
    parts.push(
      `In the last ${days} days the peak was ${countLabel(peak.visitors, "visitor")} on ${peak.day}.`,
    );
  }

  return parts.join(" ");
}

function comparison(visitors30: number, previous30: number): string {
  const change = percentChange(visitors30, previous30);
  if (change === null) return "No earlier data to compare with.";

  if (change === 0) return "Visitors are about the same as the previous 30 days.";
  if (change > 0) return `Visitors are up ${change}% on the previous 30 days.`;
  return `Visitors are down ${Math.abs(change)}% on the previous 30 days.`;
}
