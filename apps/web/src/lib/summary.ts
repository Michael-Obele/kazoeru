import { percentChange } from "./series";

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
    return `${visitors30} visitors in the last 30 days.`;
  }

  const parts: string[] = [comparison(visitors30, previous30)];

  if (series.every((point) => point.visitors === 0)) {
    parts.push(`No visitors in the last ${days} days.`);
  } else {
    let peak = series[0] ?? { day: "", visitors: 0 };
    for (const point of series) {
      if (point.visitors > peak.visitors) peak = point;
    }
    parts.push(`Peak: ${peak.visitors} visitors on ${peak.day}.`);
  }

  return parts.join(" ");
}

function comparison(visitors30: number, previous30: number): string {
  if (previous30 === 0) return "No earlier data to compare with.";

  const change = percentChange(visitors30, previous30) ?? 0;
  if (change === 0) return "Visitors are flat against the previous 30 days.";
  if (change > 0) return `Visitors are up ${change}% on the previous 30 days.`;
  return `Visitors are down ${Math.abs(change)}% on the previous 30 days.`;
}
