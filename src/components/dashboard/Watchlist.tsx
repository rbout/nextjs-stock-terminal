import { ArrowDownRight, ArrowUpRight, Plus, Star, X } from "lucide-react";
import { useRef } from "react";

import StockRow from "@/components/dashboard/StockRow";
import type { WatchlistNotice } from "@/components/dashboard/useWatchlist";
import Card from "@/components/ui/Card";
import { formatCurrency, formatPercent, signColor } from "@/lib/format";

export type WatchlistItem = {
  symbol: string;
  // Null (not 0) when the quote couldn't be fetched.
  last: number | null;
  todaysChangePercent: number | null;
};

type WatchlistProps = {
  items: WatchlistItem[];
  notice: WatchlistNotice | null;
  onAddStock: () => void;
  onRemove: (symbol: string) => void;
  onUndo: () => void;
};

export default function Watchlist({items, notice, onAddStock, onRemove, onUndo}: WatchlistProps) {
  const noticeRef = useRef<HTMLDivElement>(null);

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
                <th className="rounded-l-lg px-2 py-2 sm:px-4 font-medium">symbol</th>
                <th className="px-2 py-2 sm:px-4 font-medium">last</th>
                <th className="px-2 py-2 sm:px-4 font-medium">today&apos;s change</th>
                <th className="rounded-r-lg py-2">
                  <span className="sr-only">remove</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map(({symbol, last, todaysChangePercent}) => {
                const hasQuote = last !== null && todaysChangePercent !== null;
                const isUp = hasQuote && todaysChangePercent >= 0;
                return (
                  <StockRow
                    key={symbol}
                    symbol={symbol}
                    symbolClassName={hasQuote ? signColor(todaysChangePercent) : "text-primary"}
                  >
                    <td className="px-2 py-3 sm:px-4 text-primary">
                      {hasQuote ? formatCurrency(last) : "—"}
                    </td>
                    <td className={`px-2 py-3 sm:px-4 ${hasQuote ? signColor(todaysChangePercent) : "text-muted"}`}>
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
                    <td className="pr-2 text-right">
                      <button
                        type="button"
                        onClick={(event) => {
                          onRemove(symbol);
                          // Keeps the keyboard focus when the row goes.
                          if (event.detail === 0) noticeRef.current?.focus();
                        }}
                        aria-label={`Remove ${symbol} from watchlist`}
                        title="Remove from watchlist"
                        className="cursor-pointer rounded-md p-1.5 align-middle text-muted transition-colors hover:bg-card-border hover:text-primary"
                      >
                        <X size={16} />
                      </button>
                    </td>
                  </StockRow>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div
        ref={noticeRef}
        tabIndex={-1}
        aria-live="polite"
        className="mt-3 min-h-5 text-sm focus:outline-none"
      >
        {notice?.type === "removed" && (
          <p className="text-secondary">
            {notice.symbol} removed.{" "}
            <button
              type="button"
              onClick={onUndo}
              className="cursor-pointer font-medium text-accent hover:underline"
            >
              Undo
            </button>
          </p>
        )}
        {notice?.type === "error" && <p className="text-negative">{notice.message}</p>}
      </div>
    </Card>
  );
}
