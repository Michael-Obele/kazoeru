/** Accessible name for a sparkline. It names the busiest day, because summing daily uniques double-counts returning visitors. */
export function sparklineLabel(name: string, values: number[]): string {
  const peak = Math.max(...values, 0);
  return `${name}: visitors per day over the last 14 days, peak ${peak}`;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * SVG `points` for a polyline. Values share one scale (the series maximum, or 1 when every value is zero),
 * so a flat zero series sits on the bottom edge instead of vanishing.
 */
export function sparklinePoints(values: number[], width: number, height: number, pad = 2): string {
  if (values.length === 0) return "";

  const max = Math.max(...values, 1);
  const step = values.length > 1 ? (width - pad * 2) / (values.length - 1) : 0;

  return values
    .map((value, index) => {
      const x = round2(pad + index * step);
      const y = round2(height - pad - (value / max) * (height - pad * 2));
      return `${x},${y}`;
    })
    .join(" ");
}
