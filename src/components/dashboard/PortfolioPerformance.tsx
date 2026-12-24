"use client";

import { useState } from "react";

import Card from "@/components/ui/Card";
import LineChart from "@/components/ui/LineChart";
import { formatCurrency, formatPercent, formatUtcDate, signColor } from "@/lib/format";
import type { PortfolioHistoryPoint } from "@/lib/portfolio";
import {
  cutoffDateForRange,
  getDefaultRange,
  getRangeGain,
  isRangeRedundant,
  PORTFOLIO_RANGES,
  selectHistory,
  type PortfolioRange,
} from "@/lib/portfolio-range";

const DAY_MS = 86_400_000;
const RANGE_LABELS: Record<Exclude<PortfolioRange, "All">, string> = {
  "1M": "past month",
  "3M": "past 3 months",
  "1Y": "past year",
};

type PortfolioPerformanceProps = {
  // Oldest first, ending today.
  history: PortfolioHistoryPoint[];
  currentValue: number;
  // Deposited since `history` was loaded.
  newDeposits: number;
  onMakeTrade: () => void;
};

export default function PortfolioPerformance({
  history,
  currentValue,
  newDeposits,
  onMakeTrade,
}: PortfolioPerformanceProps) {
  const earliestDate = history.length > 0 ? new Date(history[0].date) : null;
  const [range, setRange] = useState<PortfolioRange>(() => getDefaultRange(earliestDate));

  const liveHistory = history.map((point, i) =>
    i === history.length - 1
      ? {
          ...point,
          totalValue: currentValue,
          netContributions: point.netContributions + newDeposits,
        }
      : point
  );

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-xl font-semibold text-primary">
          portfolio performance
        </h2>

        <div className="flex items-center gap-1 text-sm text-muted">
          {PORTFOLIO_RANGES.map((option) => {
            const redundant = isRangeRedundant(option, earliestDate);
            const isSelected = history.length > 0 && option === range;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setRange(option)}
                disabled={history.length === 0 || redundant}
                aria-pressed={isSelected}
                title={redundant ? "Not enough history yet for this range" : undefined}
                className={`cursor-pointer rounded-md px-2 py-1 font-medium transition-colors disabled:cursor-not-allowed ${
                  isSelected
                    ? "bg-accent text-background"
                    : "hover:text-primary disabled:opacity-50 disabled:hover:text-muted"
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <svg
            viewBox="0 0 400 40"
            className="mb-8 w-full max-w-sm text-card-border"
            fill="none"
          >
            <path
              d="M0 22 C 50 8, 100 32, 150 20 S 250 6, 300 22 S 370 30, 400 18"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          </svg>

          <p className="text-sm font-semibold text-primary">
            Nothing to chart yet
          </p>
          <p className="mt-1 text-sm text-secondary">
            Make your first trade to start tracking performance.
          </p>
          <button
            type="button"
            onClick={onMakeTrade}
            className="mt-4 cursor-pointer rounded-lg bg-primary/80 px-4 py-2 text-sm font-semibold text-background transition-colors hover:bg-primary"
          >
            Make a trade
          </button>
        </div>
      ) : (
        <PerformanceChart key={range} points={selectHistory(liveHistory, range)} range={range} />
      )}
    </Card>
  );
}

function getPeriodLabel(start: number, end: number, range: PortfolioRange): string {
  if (start === end) return "today";
  const cutoff = cutoffDateForRange(range);
  if (range !== "All" && cutoff && cutoff.getTime() - start <= 7 * DAY_MS) {
    return RANGE_LABELS[range];
  }
  const isThisYear = new Date(start).getUTCFullYear() === new Date(end).getUTCFullYear();
  return `since ${formatUtcDate(start, {
    month: "short",
    day: "numeric",
    year: isThisYear ? undefined : "numeric",
  })}`;
}

function getDateFormat(spanDays: number): Intl.DateTimeFormatOptions {
  if (spanDays <= 300) return { month: "short", day: "numeric" };
  if (spanDays <= 420) return { month: "short" };
  return { month: "short", year: "numeric" };
}

type PerformanceChartProps = {
  points: PortfolioHistoryPoint[];
  range: PortfolioRange;
};

function PerformanceChart({points, range}: PerformanceChartProps) {
  const times = points.map((point) => new Date(point.date).getTime());
  const start = times[0];
  const end = times[times.length - 1];

  const { amount, percent } = getRangeGain(points, range);
  const period = getPeriodLabel(start, end, range);
  const lastValue = points[points.length - 1].totalValue;

  return (
    <>
      <p className="mt-2 text-sm text-secondary">
        <span className={`font-medium ${signColor(amount)}`}>
          {amount > 0 ? "+" : ""}
          {formatCurrency(amount)} ({formatPercent(percent)})
        </span>{" "}
        {period}, not counting deposits
      </p>

      <div className="mt-4">
        <LineChart
          points={points.map((point, i) => ({
            time: times[i],
            value: point.totalValue,
            reference: point.netContributions,
          }))}
          ariaLabel={`Portfolio value, ${period}: from ${formatCurrency(points[0].totalValue)} to ${formatCurrency(lastValue)}`}
          dateFormat={getDateFormat((end - start) / DAY_MS)}
          minStep={1}
          renderTooltip={(i) => {
            const gain = points[i].totalValue - points[i].netContributions;
            return (
              <>
                <p className="text-sm font-medium text-primary">
                  {formatCurrency(points[i].totalValue)}
                </p>
                <p className={`text-xs ${signColor(gain)}`}>
                  {gain > 0 ? "+" : ""}
                  {formatCurrency(gain)} total gain
                </p>
                <p className="text-xs text-secondary">
                  {formatUtcDate(times[i], { month: "short", day: "numeric", year: "numeric" })}
                </p>
              </>
            );
          }}
        />
      </div>

      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-secondary">
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="w-4 border-t-2 border-accent" />
          Portfolio value
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="w-4 border-t-2 border-dashed border-muted" />
          Money you put in
        </span>
      </div>
    </>
  );
}
