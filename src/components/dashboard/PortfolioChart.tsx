import { getNiceScale } from "@/lib/chart";
import { formatWholeCurrency } from "@/lib/format";

export type ChartPoint = {
  date: string;
  value: number;
};

type PortfolioChartProps = {
  data: ChartPoint[];
};

const CHART_HEIGHT = 220;
const MAX_AXIS_LABELS = 6;

// Snapshot dates are midnight UTC; local time could show the day before.
function formatAxisLabel(date: Date, spanDays: number): string {
  if (spanDays <= 45) {
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  }
  if (spanDays <= 420) {
    return date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
  }
  return date.toLocaleDateString("en-US", { year: "numeric", timeZone: "UTC" });
}

// Picks which x-axis ticks get text; every point still stays on the line.
function pickLabelIndices(length: number, maxLabels = MAX_AXIS_LABELS): Set<number> {
  if (length <= maxLabels) return new Set(Array.from({ length }, (_, i) => i));

  const indices = new Set<number>();
  for (let i = 0; i < maxLabels; i++) {
    indices.add(Math.round((i / (maxLabels - 1)) * (length - 1)));
  }
  return indices;
}

export default function PortfolioChart({data}: PortfolioChartProps) {
  const values = data.map((point) => point.value);
  const scale = getNiceScale(Math.min(...values), Math.max(...values));
  const range = scale.max - scale.min || 1;
  const percentFromValue = (value: number) => ((value - scale.min) / range) * 100;

  const dates = data.map((point) => new Date(point.date));
  const spanDays =
    dates.length > 1
      ? (dates[dates.length - 1].getTime() - dates[0].getTime()) / 86_400_000
      : 0;
  const labelIndices = pickLabelIndices(data.length);

  return (
    <div className="grid w-full grid-cols-[auto_1fr]">
      <div
        className="flex flex-col justify-between pr-3 text-right text-xs text-muted"
        style={{ height: CHART_HEIGHT }}
      >
        {[...scale.ticks].reverse().map((tick) => (
          <span key={tick}>{formatWholeCurrency(tick)}</span>
        ))}
      </div>

      <div className="relative" style={{ height: CHART_HEIGHT }}>
        {scale.ticks.map((tick) => (
          <div
            key={tick}
            className="absolute inset-x-0 border-t border-card-border"
            style={{ top: `${100 - percentFromValue(tick)}%` }}
          />
        ))}

        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full overflow-visible"
        >
          <polyline
            points={data
              .map((point, i) => {
                const x = (i / Math.max(data.length - 1, 1)) * 100;
                const y = 100 - percentFromValue(point.value);
                return `${x},${y}`;
              })
              .join(" ")}
            fill="none"
            className="stroke-accent"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* One point draws no line. Not in the SVG, which would stretch the dot. */}
        {data.length === 1 && (
          <div
            className="absolute left-0 h-2 w-2 -translate-y-1/2 rounded-full bg-accent"
            style={{ top: `${100 - percentFromValue(data[0].value)}%` }}
          />
        )}
      </div>

      <div />
      <div className="flex justify-between pt-2 text-xs text-muted">
        {data.map((point, i) => (
          <span key={point.date}>
            {labelIndices.has(i) ? formatAxisLabel(dates[i], spanDays) : ""}
          </span>
        ))}
      </div>
    </div>
  );
}
