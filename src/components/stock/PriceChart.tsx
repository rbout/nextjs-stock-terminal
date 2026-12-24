"use client";

import { useState } from "react";

import PriceHistoryCard, { PriceHistoryMessage } from "@/components/stock/PriceHistoryCard";
import LineChart from "@/components/ui/LineChart";
import { formatCurrency, formatPercent, formatUtcDate, signColor } from "@/lib/format";
import type { PriceHistory } from "@/lib/price-history";
import {
  getRangeStart,
  PRICE_RANGES,
  selectRange,
  toUtcDate,
  withCurrentPrice,
  type PricePoint,
  type PriceRangeKey,
} from "@/lib/price-series";

const RANGE_LABELS: Record<PriceRangeKey, string> = {
  "1M": "past month",
  "3M": "past 3 months",
  "1Y": "past year",
};
const TWO_WEEKS_MS = 14 * 86_400_000;

type PriceChartProps = {
  symbol: string;
  // Null when it couldn't be loaded.
  daily: PriceHistory | null;
  current: PricePoint;
};

export default function PriceChart({symbol, daily, current}: PriceChartProps) {
  const [range, setRange] = useState<PriceRangeKey>("3M");
  const [weekly, setWeekly] = useState<PriceHistory | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const history = range === "1Y" ? weekly : daily;
  const points = history?.points.length
    ? selectRange(withCurrentPrice(history.points, current), range)
    : [];

  async function handleRangeChange(next: PriceRangeKey) {
    setRange(next);
    if (next !== "1Y" || weekly || isLoading) return;

    setIsLoading(true);
    try {
      const response = await fetch(`/api/stocks/${encodeURIComponent(symbol)}/history`);
      if (response.ok) setWeekly(await response.json());
    } catch {
      // Falls through to the "not available" message.
    } finally {
      setIsLoading(false);
    }
  }

  const rangeButtons = (
    <div className="flex items-center gap-1 text-sm text-muted">
      {PRICE_RANGES.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => handleRangeChange(option)}
          aria-pressed={option === range}
          className={`cursor-pointer rounded-md px-2 py-1 font-medium transition-colors ${
            option === range ? "bg-accent text-background" : "hover:text-primary"
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );

  return (
    <PriceHistoryCard actions={rangeButtons}>
      {points.length >= 2 ? (
        <Chart
          key={range}
          symbol={symbol}
          points={points}
          range={range}
          asOf={history?.isStale ? history.points.at(-1)!.date : null}
        />
      ) : (
        <PriceHistoryMessage>
          {range === "1Y" && isLoading ? "Loading…" : "Price history isn't available right now."}
        </PriceHistoryMessage>
      )}
    </PriceHistoryCard>
  );
}

type ChartProps = {
  symbol: string;
  points: PricePoint[];
  range: PriceRangeKey;
  // Set when the saved prices are out of date.
  asOf: string | null;
};

function Chart({symbol, points, range, asOf}: ChartProps) {
  const times = points.map((point) => toUtcDate(point.date).getTime());
  const start = times[0];
  const first = points[0];
  const last = points[points.length - 1];
  const change = last.close - first.close;
  const changePercent = (change / first.close) * 100;

  // Recently listed stocks don't go back the full range.
  const isPartial = start - getRangeStart(last.date, range).getTime() > TWO_WEEKS_MS;
  const period = isPartial
    ? `since ${formatUtcDate(start, { month: "short", day: "numeric" })}`
    : RANGE_LABELS[range];

  return (
    <>
      <p className={`mt-2 text-sm font-medium ${signColor(change)}`}>
        {change > 0 ? "+" : ""}
        {formatCurrency(change)} ({formatPercent(changePercent)}) {period}
      </p>

      <div className="mt-4">
        <LineChart
          points={points.map((point, i) => ({ time: times[i], value: point.close }))}
          ariaLabel={`${symbol} price, ${period}: from ${formatCurrency(first.close)} to ${formatCurrency(last.close)}`}
          dateFormat={
            range === "1Y" && !isPartial ? { month: "short" } : { month: "short", day: "numeric" }
          }
          minStep={0.01}
          renderTooltip={(i) => (
            <>
              <p className="text-sm font-medium text-primary">{formatCurrency(points[i].close)}</p>
              <p className="text-xs text-secondary">
                {formatUtcDate(times[i], { month: "short", day: "numeric", year: "numeric" })}
              </p>
            </>
          )}
        />
      </div>

      <p className="mt-3 text-xs text-secondary">
        {range === "1Y" ? "Weekly" : "Daily"} closing prices
        {asOf &&
          ` as of ${formatUtcDate(toUtcDate(asOf), { month: "short", day: "numeric" })}`}
        . The last point is the current price.
      </p>
    </>
  );
}
