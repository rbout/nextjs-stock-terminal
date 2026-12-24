"use client";

import { useState, type PointerEvent } from "react";

import { getNiceScale } from "@/lib/chart";
import { formatCurrency, formatUtcDate, formatWholeCurrency } from "@/lib/format";

const MAX_AXIS_LABELS = 5;
const DAY_MS = 86_400_000;

export type LineChartPoint = {
  time: number;
  value: number;
  // Drawn as a dashed line.
  reference?: number;
};

type LineChartProps = {
  // Oldest first, at least one.
  points: LineChartPoint[];
  ariaLabel: string;
  dateFormat: Intl.DateTimeFormatOptions;
  minStep: number;
  renderTooltip: (index: number) => React.ReactNode;
};

function getScale(points: LineChartPoint[], minStep: number) {
  const values = points.flatMap(({ value, reference }) =>
    reference === undefined ? [value] : [value, reference]
  );
  const low = Math.min(...values);
  const high = Math.max(...values);
  // A flat line has no range to scale to.
  const padding = low === high ? Math.abs(low) * 0.01 : 0;
  return getNiceScale(low - padding, high + padding, 6, minStep);
}

export default function LineChart({points, ariaLabel, dateFormat, minStep, renderTooltip}: LineChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const scale = getScale(points, minStep);
  const hasCents = scale.ticks.some((tick) => Math.abs(tick - Math.round(tick)) > 0.001);
  const formatTick = hasCents ? formatCurrency : formatWholeCurrency;

  const start = points[0].time;
  const span = points[points.length - 1].time - start;
  const toX = (time: number) => (span === 0 ? 0 : ((time - start) / span) * 100);
  const toY = (value: number) => 100 - ((value - scale.min) / (scale.max - scale.min)) * 100;

  // Avoids repeated dates on short spans.
  const labelCount = Math.min(MAX_AXIS_LABELS, Math.floor(span / DAY_MS) + 1);
  const axisTimes = Array.from(
    { length: labelCount },
    (_, i) => start + (span * i) / Math.max(labelCount - 1, 1)
  );

  const referencePath =
    points[0].reference === undefined
      ? null
      : points
          .map(({ time, reference = 0 }, i) =>
            i === 0 ? `M0 ${toY(reference)}` : `H${toX(time)}V${toY(reference)}`
          )
          .join("") + "H100";

  function handlePointer(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    let nearest = 0;
    points.forEach(({ time }, i) => {
      if (Math.abs(toX(time) - x) < Math.abs(toX(points[nearest].time) - x)) nearest = i;
    });
    setActiveIndex(nearest);
  }

  const active = activeIndex === null ? undefined : points[activeIndex];
  const activeX = active ? toX(active.time) : 0;

  return (
    <div className="grid grid-cols-[auto_1fr]">
      <div className="relative h-55 pr-3 text-right text-xs text-muted">
        {/* Sizes the column, since the labels are positioned. */}
        <span className="invisible">{formatTick(scale.max)}</span>
        {scale.ticks.map((tick) => (
          <span
            key={tick}
            className="absolute right-3 -translate-y-1/2"
            style={{ top: `${toY(tick)}%` }}
          >
            {formatTick(tick)}
          </span>
        ))}
      </div>

      <div
        role="img"
        aria-label={ariaLabel}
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
          {referencePath && (
            <path
              d={referencePath}
              fill="none"
              className="stroke-muted"
              strokeWidth="1.5"
              strokeDasharray="4 4"
              vectorEffect="non-scaling-stroke"
            />
          )}
          <polyline
            points={points.map(({ time, value }) => `${toX(time)},${toY(value)}`).join(" ")}
            fill="none"
            className="stroke-accent"
            strokeWidth="2"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* Outside the SVG, which would stretch it. */}
        {points.length === 1 && (
          <div
            className="absolute left-0 h-2 w-2 -translate-y-1/2 rounded-full bg-accent"
            style={{ top: `${toY(points[0].value)}%` }}
          />
        )}

        {active && activeIndex !== null && (
          <div className="pointer-events-none">
            <div
              className="absolute inset-y-0 border-l border-dashed border-muted"
              style={{ left: `${activeX}%` }}
            />
            <div
              className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent"
              style={{ left: `${activeX}%`, top: `${toY(active.value)}%` }}
            />
            <div
              className="absolute top-1 whitespace-nowrap rounded-lg border border-card-border bg-background px-3 py-1.5"
              style={
                activeX > 50
                  ? { right: `calc(${100 - activeX}% + 10px)` }
                  : { left: `calc(${activeX}% + 10px)` }
              }
            >
              {renderTooltip(activeIndex)}
            </div>
          </div>
        )}
      </div>

      <div />
      <div className="flex justify-between pt-2 text-xs text-muted">
        {axisTimes.map((time) => (
          <span key={time}>{formatUtcDate(time, dateFormat)}</span>
        ))}
      </div>
    </div>
  );
}
