// Split from portfolio.ts so client components don't bundle Prisma.
export const PORTFOLIO_RANGES = ["1M", "3M", "1Y", "All"] as const;
export type PortfolioRange = (typeof PORTFOLIO_RANGES)[number];

export function cutoffDateForRange(range: PortfolioRange): Date | null {
  // UTC, to match snapshot dates.
  const now = new Date();
  const [year, month, day] = [now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()];
  switch (range) {
    case "1M":
      return new Date(Date.UTC(year, month - 1, day));
    case "3M":
      return new Date(Date.UTC(year, month - 3, day));
    case "1Y":
      return new Date(Date.UTC(year - 1, month, day));
    case "All":
      return null;
  }
}

type HistoryPoint = {
  date: string;
  totalValue: number;
  netContributions: number;
};

// Starts at the last value on or before the cutoff, since some days have none.
export function selectHistory<T extends HistoryPoint>(points: T[], range: PortfolioRange): T[] {
  const cutoff = cutoffDateForRange(range);
  if (!cutoff) return points;
  const startIndex = points.findLastIndex((point) => new Date(point.date) <= cutoff);
  return points.slice(Math.max(startIndex, 0));
}

// Percent is against the starting value plus deposits since. "All" starts from zero.
export function getRangeGain(points: HistoryPoint[], range: PortfolioRange) {
  const first = points[0];
  const last = points[points.length - 1];
  const start =
    range === "All"
      ? { totalValue: 0, netContributions: 0 }
      : { totalValue: first.totalValue, netContributions: first.netContributions };

  const deposits = last.netContributions - start.netContributions;
  const base = start.totalValue + deposits;
  const amount = last.totalValue - base;
  return { amount, percent: base > 0 ? (amount / base) * 100 : 0 };
}

// True when this range's cutoff wouldn't exclude any real history, i.e. it
// would show the exact same points as "All" — used to disable the button
// rather than let it look broken when clicked.
export function isRangeRedundant(range: PortfolioRange, earliestDate: Date | null): boolean {
  if (range === "All" || !earliestDate) return false;
  const cutoff = cutoffDateForRange(range);
  return cutoff !== null && earliestDate >= cutoff;
}

export function getDefaultRange(earliestDate: Date | null): PortfolioRange {
  return isRangeRedundant("1Y", earliestDate) ? "All" : "1Y";
}
