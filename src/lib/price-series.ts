export type PricePoint = {
  date: string; // YYYY-MM-DD
  close: number;
};

export type WeeklyRow = PricePoint & { adjustedClose: number };

export const PRICE_RANGES = ["1M", "3M", "1Y"] as const;
export type PriceRangeKey = (typeof PRICE_RANGES)[number];

const RANGE_MONTHS: Record<PriceRangeKey, number> = { "1M": 1, "3M": 3, "1Y": 12 };

export function toMarketDate(date: Date): string {
  return date.toLocaleDateString("en-CA", { timeZone: "America/New_York" });
}

export function toUtcDate(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

// True once a weekday's close could have been added since the last fetch.
export function needsRefresh(fetchedAt: Date, now: Date): boolean {
  const today = toMarketDate(now);
  const day = toUtcDate(toMarketDate(fetchedAt));
  while (day.toISOString().slice(0, 10) < today) {
    if (day.getUTCDay() !== 0 && day.getUTCDay() !== 6) return true;
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return false;
}

export function withCurrentPrice(points: PricePoint[], current: PricePoint): PricePoint[] {
  return [...points.filter((point) => point.date < current.date), current];
}

export function getRangeStart(end: string, range: PriceRangeKey): Date {
  const start = toUtcDate(end);
  start.setUTCMonth(start.getUTCMonth() - RANGE_MONTHS[range]);
  return start;
}

export function selectRange(points: PricePoint[], range: PriceRangeKey): PricePoint[] {
  const last = points.at(-1);
  if (!last) return [];
  const start = getRangeStart(last.date, range).toISOString().slice(0, 10);
  return points.filter((point) => point.date >= start);
}

type Split = {
  // The split happened after `after` and on or before `by`.
  after: string;
  by: string;
  ratio: number;
};

// Alpha Vantage's adjustment factor also moves with dividends, but only a split moves it this much at once.
function findSplits(rows: WeeklyRow[]): Split[] {
  const splits: Split[] = [];
  for (let i = 1; i < rows.length; i++) {
    const before = rows[i - 1].adjustedClose / rows[i - 1].close;
    const ratio = before / (rows[i].adjustedClose / rows[i].close);
    if (ratio < 0.85 || ratio > 1.18) {
      splits.push({ after: rows[i - 1].date, by: rows[i].date, ratio });
    }
  }
  return splits;
}

function scaleBefore(points: PricePoint[], index: number, ratio: number): PricePoint[] {
  return points.map((point, i) => (i < index ? { ...point, close: point.close * ratio } : point));
}

// Corrects for splits only: `adjustedClose` would also take dividends out of the price.
export function adjustWeekly(rows: WeeklyRow[]): PricePoint[] {
  return findSplits(rows).reduce<PricePoint[]>(
    (points, split) =>
      scaleBefore(points, points.findIndex((point) => point.date === split.by), split.ratio),
    rows.map(({ date, close }) => ({ date, close }))
  );
}

export function hasSuspiciousJump(points: PricePoint[]): boolean {
  return points.some((point, i) => {
    if (i === 0) return false;
    const change = point.close / points[i - 1].close;
    return change < 0.7 || change > 1.4;
  });
}

export function adjustDaily(points: PricePoint[], weeklyRows: WeeklyRow[]): PricePoint[] {
  return findSplits(weeklyRows).reduce((adjusted, split) => {
    // The split day is the one in that week whose price change best matches the ratio.
    let splitIndex = -1;
    let bestError = Infinity;
    for (let i = 1; i < points.length; i++) {
      if (points[i].date <= split.after || points[i].date > split.by) continue;
      const error = Math.abs(Math.log(points[i].close / points[i - 1].close / split.ratio));
      if (error < bestError) [splitIndex, bestError] = [i, error];
    }
    return splitIndex === -1 ? adjusted : scaleBefore(adjusted, splitIndex, split.ratio);
  }, points);
}
