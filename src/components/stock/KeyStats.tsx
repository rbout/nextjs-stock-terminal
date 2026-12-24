import Card from "@/components/ui/Card";
import type { KeyMetrics, Quote } from "@/lib/finnhub";
import { formatCompactCurrency, formatCompactNumber, formatCurrency, formatPercent } from "@/lib/format";
import { getKeyStats, type PriceRange } from "@/lib/key-stats";

type KeyStatsProps = {
  quote: Quote;
  // Null when they couldn't be fetched.
  metrics: KeyMetrics | null;
};

function RangeBar({label, range, price}: {label: string; range: PriceRange; price: number}) {
  return (
    <div>
      <p className="text-sm text-secondary">{label}</p>
      <div
        role="img"
        aria-label={`Current price ${formatCurrency(price)}, ${Math.round(range.percent)}% of the way from low to high`}
        className="relative my-2.5 h-1 rounded-full bg-card-border"
      >
        <div
          className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent"
          style={{ left: `${range.percent}%` }}
        />
      </div>
      <div className="flex justify-between text-sm font-medium text-primary">
        <span>{formatCurrency(range.low)}</span>
        <span>{formatCurrency(range.high)}</span>
      </div>
    </div>
  );
}

export default function KeyStats({quote, metrics}: KeyStatsProps) {
  const { dayRange, yearRange, averageVolume } = getKeyStats(quote, metrics);
  const hasRange = dayRange !== null || yearRange !== null;

  const format = (value: number | null | undefined, formatter: (value: number) => string) =>
    value == null ? null : formatter(value);
  const stats: [string, string | null][] = [
    ["Open", format(quote.open, formatCurrency)],
    ["Previous close", format(quote.previousClose, formatCurrency)],
    ["Market cap", format(metrics?.marketCap, formatCompactCurrency)],
    ["Avg volume (10 days)", format(averageVolume, formatCompactNumber)],
    ["P/E ratio", format(metrics?.peRatio, (value) => value.toFixed(2))],
    [
      "Dividend yield",
      format(metrics?.dividendYieldPercent, (value) => formatPercent(value, { withSign: false })),
    ],
  ];

  return (
    <Card className="p-6">
      <h2 className="font-serif text-xl font-semibold text-primary">
        key stats
      </h2>

      {hasRange && (
        <div className="mt-4 space-y-5 border-b border-card-border pb-5">
          {dayRange && <RangeBar label="Day range" range={dayRange} price={quote.price} />}
          {yearRange && <RangeBar label="52-week range" range={yearRange} price={quote.price} />}
        </div>
      )}

      <dl className={`grid grid-cols-2 gap-x-5 gap-y-4 text-sm ${hasRange ? "mt-5" : "mt-4"}`}>
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-secondary">{label}</dt>
            <dd className={`mt-0.5 ${value ? "font-medium text-primary" : "text-muted"}`}>
              {value ?? "—"}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
