"use client";

import { useState } from "react";

import Card from "@/components/ui/Card";
import PortfolioChart from "@/components/dashboard/PortfolioChart";
import type { PortfolioHistoryPoint } from "@/lib/portfolio";
import { getDefaultRange, isRangeRedundant, PORTFOLIO_RANGES, type PortfolioRange } from "@/lib/portfolio-range";

type PortfolioPerformanceProps = {
  initialData?: PortfolioHistoryPoint[];
  initialEarliestSnapshotDate?: string | null;
  currentValue: number;
  onMakeTrade: () => void;
};

export default function PortfolioPerformance({
  initialData = [],
  initialEarliestSnapshotDate = null,
  currentValue,
  onMakeTrade,
}: PortfolioPerformanceProps) {
  const [earliestDate] = useState(
    initialEarliestSnapshotDate ? new Date(initialEarliestSnapshotDate) : null
  );
  const [selectedRange, setSelectedRange] = useState<PortfolioRange>(() =>
    getDefaultRange(earliestDate)
  );
  const [points, setPoints] = useState(initialData);
  const [isLoading, setIsLoading] = useState(false);

  // The last point is always today's, so use the live value to reflect deposits.
  const chartData = points.map((point, i) => ({
    date: point.date,
    value: i === points.length - 1 ? currentValue : point.totalValue,
  }));

  const selectedRangeIsRedundant = isRangeRedundant(selectedRange, earliestDate);

  async function handleRangeChange(range: PortfolioRange) {
    if (range === selectedRange) return;
    setSelectedRange(range);
    setIsLoading(true);

    try {
      const response = await fetch(`/api/portfolio/history?range=${range}`);
      if (!response.ok) return;
      const data = await response.json();
      setPoints(data.points);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Card className="flex h-full flex-col p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-xl font-semibold text-primary">
          portfolio performance
        </h2>

        <div className="flex items-center gap-1 text-sm text-muted">
          {PORTFOLIO_RANGES.map((range) => {
            const redundant = isRangeRedundant(range, earliestDate);
            return (
              <button
                key={range}
                type="button"
                onClick={() => handleRangeChange(range)}
                disabled={points.length === 0 || isLoading || redundant}
                title={redundant ? "Not enough history yet for this range" : undefined}
                className={`cursor-pointer rounded-md px-2 py-1 font-medium transition-colors disabled:cursor-not-allowed ${
                  points.length > 0 && selectedRange === range
                    ? "bg-accent text-background"
                    : "hover:text-primary disabled:hover:text-muted"
                }`}
              >
                {range}
              </button>
            );
          })}
        </div>
      </div>

      {points.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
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
        <>
          <div className="mt-6 flex flex-1 items-center">
            <PortfolioChart data={chartData} />
          </div>
          {selectedRangeIsRedundant && (
            <p className="mt-2 text-center text-xs text-muted">
              Showing all available history
            </p>
          )}
        </>
      )}
    </Card>
  );
}
