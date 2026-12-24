import type { KeyMetrics, Quote } from "@/lib/finnhub";

export type PriceRange = {
  low: number;
  high: number;
  // Where the current price sits between low and high, 0 to 100.
  percent: number;
};

export type KeyStatsData = {
  dayRange: PriceRange | null;
  yearRange: PriceRange | null;
  averageVolume: number | null;
};

function toRange(low: number, high: number, price: number): PriceRange | null {
  if (high <= low) return null;
  const percent = ((price - low) / (high - low)) * 100;
  return { low, high, percent: Math.min(100, Math.max(0, percent)) };
}

export function getKeyStats(quote: Quote, metrics: KeyMetrics | null): KeyStatsData {
  const { price } = quote;
  const dayLow = quote.dayLow ?? price;
  const dayHigh = quote.dayHigh ?? price;
  const dayRange = toRange(dayLow, dayHigh, price);

  const yearLow = metrics?.yearLow ?? null;
  const yearHigh = metrics?.yearHigh ?? null;
  if (yearLow === null || yearHigh === null) {
    return { dayRange, yearRange: null, averageVolume: metrics?.averageVolume ?? null };
  }

  // Finnhub returns BRK.A's figures for BRK.B, so drop these when they're wildly off the price.
  if (price > yearHigh * 2 || price < yearLow / 2) {
    return { dayRange, yearRange: null, averageVolume: null };
  }

  return {
    dayRange,
    // Metrics can lag the price, so include today in case it set a new high or low.
    yearRange: toRange(
      Math.min(yearLow, dayLow, price),
      Math.max(yearHigh, dayHigh, price),
      price
    ),
    averageVolume: metrics?.averageVolume ?? null,
  };
}
