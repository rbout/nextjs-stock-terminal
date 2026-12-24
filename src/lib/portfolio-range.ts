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

// True when this range's cutoff wouldn't exclude any real history, i.e. it
// would show the exact same points as "All" — used to disable the button
// rather than let it look broken when clicked.
export function isRangeRedundant(range: PortfolioRange, earliestDate: Date | null): boolean {
  if (range === "All" || !earliestDate) return false;
  const cutoff = cutoffDateForRange(range);
  return cutoff !== null && earliestDate >= cutoff;
}

// If every narrower range would be disabled anyway, land on "All" instead
// of a default that's redundant (and thus unclickable) on first render.
export function getDefaultRange(earliestDate: Date | null): PortfolioRange {
  const allOthersRedundant = PORTFOLIO_RANGES.filter((range) => range !== "All").every((range) =>
    isRangeRedundant(range, earliestDate)
  );
  return allOthersRedundant ? "All" : "1Y";
}
