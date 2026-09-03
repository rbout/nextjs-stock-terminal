import { ArrowDownRight, ArrowUpRight, Plus, Star } from "lucide-react";

import Card from "@/components/ui/Card";
import { formatCurrency, formatPercent, signColor } from "@/lib/format";

export type WatchlistItem = {
  symbol: string;
  // Null (not 0) when the quote couldn't be fetched.
  last: number | null;
  todaysChangePercent: number | null;
};

type WatchlistProps = {
  items?: WatchlistItem[];
  onAddStock?: () => void;
};

export default function Watchlist({items = [], onAddStock}: WatchlistProps) {
  return (
    <Card className="flex h-full flex-col p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-xl font-semibold text-primary">
          watchlist
        </h2>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onAddStock}
            className="flex cursor-pointer items-center gap-1 text-sm font-medium text-accent hover:underline"
          >
            <Plus size={14} />
            Add
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/15">
            <Star size={20} className="text-accent" />
          </div>
          <p className="mt-4 text-sm font-semibold text-primary">
            No stocks yet
          </p>
          <p className="mt-1 text-sm text-secondary">
            Track stocks here before you buy them.
          </p>
          <button
            type="button"
            onClick={onAddStock}
            className="mt-4 cursor-pointer rounded-lg bg-primary/80 px-4 py-2 text-sm font-semibold text-background transition-colors hover:bg-primary"
          >
            Add a stock
          </button>
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-background text-secondary">
                <th className="rounded-l-lg px-4 py-2 font-medium">symbol</th>
                <th className="px-4 py-2 font-medium">last</th>
                <th className="rounded-r-lg px-4 py-2 font-medium">today&apos;s change</th>
              </tr>
            </thead>
            <tbody>
              {items.map(({symbol, last, todaysChangePercent}) => {
                const hasQuote = last !== null && todaysChangePercent !== null;
                const isUp = hasQuote && todaysChangePercent >= 0;
                return (
                  <tr key={symbol} className="border-b border-card-border last:border-none">
                    <td className={`px-4 py-3 font-medium ${hasQuote ? signColor(todaysChangePercent) : "text-primary"}`}>
                      {symbol}
                    </td>
                    <td className="px-4 py-3 text-primary">
                      {hasQuote ? formatCurrency(last) : "—"}
                    </td>
                    <td className={`px-4 py-3 ${hasQuote ? signColor(todaysChangePercent) : "text-muted"}`}>
                      {hasQuote ? (
                        <span className="inline-flex items-center gap-1">
                          {isUp ? (
                            <ArrowUpRight size={14} />
                          ) : (
                            <ArrowDownRight size={14} />
                          )}
                          {formatPercent(todaysChangePercent)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
