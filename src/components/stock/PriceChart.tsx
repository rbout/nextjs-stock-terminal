"use client";

import { useState, type PointerEvent } from "react";

import PriceHistoryCard, { PriceHistoryMessage } from "@/components/stock/PriceHistoryCard";
import { getNiceScale } from "@/lib/chart";
import { formatCurrency, formatPercent, signColor } from "@/lib/format";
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
const AXIS_LABEL_COUNT = 5;
const TWO_WEEKS_MS = 14 * 86_400_000;

type PriceChartProps = {
  symbol: string;
  // Null when it couldn't be loaded.
  daily: PriceHistory | null;
  current: PricePoint;
};

function formatDate(time: number, options: Intl.DateTimeFormatOptions): string {
  return new Date(time).toLocaleDateString("en-US", { timeZone: "UTC", ...options });
}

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
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const closes = points.map((point) => point.close);
  const scale = getNiceScale(Math.min(...closes), Math.max(...closes), 6, 0.01);
  const hasCents = scale.ticks.some((tick) => Math.abs(tick - Math.round(tick)) > 0.001);

  const times = points.map((point) => toUtcDate(point.date).getTime());
  const start = times[0];
  const end = times[times.length - 1];
  const toX = (time: number) => ((time - start) / (end - start)) * 100;
  const toY = (close: number) => 100 - ((close - scale.min) / (scale.max - scale.min)) * 100;

  const first = points[0];
  const last = points[points.length - 1];
  const change = last.close - first.close;
  const changePercent = (change / first.close) * 100;

  // Recently listed stocks don't go back the full range.
  const isPartial = start - getRangeStart(last.date, range).getTime() > TWO_WEEKS_MS;
  const period = isPartial
    ? `since ${formatDate(start, { month: "short", day: "numeric" })}`
    : RANGE_LABELS[range];

  const axisTimes = Array.from(
    { length: AXIS_LABEL_COUNT },
    (_, i) => start + ((end - start) * i) / (AXIS_LABEL_COUNT - 1)
  );

  function handlePointer(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    let nearest = 0;
    times.forEach((time, i) => {
      if (Math.abs(toX(time) - x) < Math.abs(toX(times[nearest]) - x)) nearest = i;
    });
    setActiveIndex(nearest);
  }

  const active = activeIndex === null ? null : points[activeIndex];
  const activeX = activeIndex === null ? 0 : toX(times[activeIndex]);

  return (
    <>
      <p className={`mt-2 text-sm font-medium ${signColor(change)}`}>
        {change > 0 ? "+" : ""}
        {formatCurrency(change)} ({formatPercent(changePercent)}) {period}
      </p>

      <div className="mt-4 grid grid-cols-[auto_1fr]">
        <div className="relative h-55 pr-3 text-right text-xs text-muted">
          {/* Sizes the column, since the labels are positioned. */}
          <span className="invisible">{formatTick(scale.max, hasCents)}</span>
          {scale.ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-3 -translate-y-1/2"
              style={{ top: `${toY(tick)}%` }}
            >
              {formatTick(tick, hasCents)}
            </span>
          ))}
        </div>

        <div
          role="img"
          aria-label={`${symbol} price, ${period}: from ${formatCurrency(first.close)} to ${formatCurrency(last.close)}`}
          className="relative h-55 touch-pan-y"
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onPointerLeave={() => setActiveIndex(null)}
        >
          {scale.ticks.map((tick) => (
            <div
              key={tick}
              className="absolute inset-x-0 border-t border-card-border"
              style={{ top: `${toY(tick)}%` }}
            />
          ))}

          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full overflow-visible"
          >
            <polyline
              points={points.map((point, i) => `${toX(times[i])},${toY(point.close)}`).join(" ")}
              fill="none"
              className="stroke-accent"
              strokeWidth="2"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {active && activeIndex !== null && (
            <div className="pointer-events-none">
              <div
                className="absolute inset-y-0 border-l border-dashed border-muted"
                style={{ left: `${activeX}%` }}
              />
              <div
                className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent"
                style={{ left: `${activeX}%`, top: `${toY(active.close)}%` }}
              />
              <div
                className="absolute top-1 whitespace-nowrap rounded-lg border border-card-border bg-background px-3 py-1.5"
                style={
                  activeX > 50
                    ? { right: `calc(${100 - activeX}% + 10px)` }
                    : { left: `calc(${activeX}% + 10px)` }
                }
              >
                <p className="text-sm font-medium text-primary">{formatCurrency(active.close)}</p>
                <p className="text-xs text-secondary">
                  {formatDate(times[activeIndex], { month: "short", day: "numeric", year: "numeric" })}
                </p>
              </div>
            </div>
          )}
        </div>

        <div />
        <div className="flex justify-between pt-2 text-xs text-muted">
          {axisTimes.map((time) => (
            <span key={time}>
              {formatDate(
                time,
                range === "1Y" && !isPartial
                  ? { month: "short" }
                  : { month: "short", day: "numeric" }
              )}
            </span>
          ))}
        </div>
      </div>

      <p className="mt-3 text-xs text-secondary">
        {range === "1Y" ? "Weekly" : "Daily"} closing prices
        {asOf &&
          ` as of ${formatDate(toUtcDate(asOf).getTime(), { month: "short", day: "numeric" })}`}
        . The last point is the current price.
      </p>
    </>
  );
}

function formatTick(value: number, hasCents: boolean): string {
  return hasCents ? formatCurrency(value) : `$${Math.round(value).toLocaleString("en-US")}`;
}
