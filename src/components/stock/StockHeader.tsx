"use client";

import { ArrowLeft, Star } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import TradeModal from "@/components/stock/TradeModal";
import { formatCurrency, formatPercent, signColor } from "@/lib/format";

type StockHeaderProps = {
  symbol: string;
  companyName: string;
  exchange: string | null;
  logoUrl: string | null;
  price: number;
  change: number;
  changePercent: number;
  initialIsWatchlisted: boolean;
  sharesOwned: number;
  buyingPower: number;
};

async function saveWatchlisted(symbol: string, isWatchlisted: boolean): Promise<boolean> {
  try {
    const response = isWatchlisted
      ? await fetch("/api/watchlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ symbol }),
        })
      : await fetch(`/api/watchlist/${encodeURIComponent(symbol)}`, { method: "DELETE" });
    // 409: already on the list.
    return response.ok || (isWatchlisted && response.status === 409);
  } catch {
    return false;
  }
}

export default function StockHeader({
  symbol,
  companyName,
  exchange,
  logoUrl,
  price,
  change,
  changePercent,
  initialIsWatchlisted,
  sharesOwned,
  buyingPower,
}: StockHeaderProps) {
  const router = useRouter();
  const [isWatchlisted, setIsWatchlisted] = useState(initialIsWatchlisted);
  const [watchlistError, setWatchlistError] = useState<string | null>(null);
  const wantsWatchlisted = useRef(initialIsWatchlisted);
  const savedWatchlisted = useRef(initialIsWatchlisted);
  const isSyncing = useRef(false);
  const [tradeSide, setTradeSide] = useState<"BUY" | "SELL" | null>(null);
  const canSell = sharesOwned > 0;

  function handleToggleWatchlist() {
    wantsWatchlisted.current = !wantsWatchlisted.current;
    setIsWatchlisted(wantsWatchlisted.current);
    setWatchlistError(null);
    syncWatchlist();
  }

  // One request at a time, so quick clicks stay in order.
  async function syncWatchlist() {
    if (isSyncing.current) return;
    isSyncing.current = true;

    while (wantsWatchlisted.current !== savedWatchlisted.current) {
      const isAdding = wantsWatchlisted.current;
      if (await saveWatchlisted(symbol, isAdding)) {
        savedWatchlisted.current = isAdding;
      } else {
        wantsWatchlisted.current = savedWatchlisted.current;
        setIsWatchlisted(savedWatchlisted.current);
        setWatchlistError(
          isAdding
            ? `Couldn't add ${symbol} to your watchlist. Please try again.`
            : `Couldn't remove ${symbol} from your watchlist. Please try again.`
        );
      }
    }

    isSyncing.current = false;
    // Keeps the back button from showing the old list.
    router.refresh();
  }

  return (
    <div>
      <Link
        href="/market"
        className="inline-flex items-center gap-1.5 text-sm text-secondary hover:text-primary"
      >
        <ArrowLeft size={16} />
        Back to market
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- external, arbitrary-domain logo URLs; not worth allowlisting every possible host
            <img
              src={logoUrl}
              alt=""
              className="h-12 w-12 rounded-full border border-card-border object-contain"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/15 text-lg font-semibold text-accent">
              {symbol.slice(0, 1)}
            </div>
          )}

          <div>
            <div className="flex items-baseline gap-2">
              <h1 className="font-serif text-xl font-semibold text-primary">
                {companyName}
              </h1>
              <span className="text-sm text-secondary">
                {symbol}
                {exchange ? ` · ${exchange}` : ""}
              </span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-serif text-3xl font-semibold text-primary">
                {formatCurrency(price)}
              </span>
              <span className={`text-sm font-medium ${signColor(change)}`}>
                {change > 0 ? "+" : ""}
                {formatCurrency(change)} ({formatPercent(changePercent)}) today
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleWatchlist}
            aria-pressed={isWatchlisted}
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-card-border bg-card px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-background"
          >
            <Star
              size={16}
              className={isWatchlisted ? "fill-accent text-accent" : "text-secondary"}
            />
            Watchlist
          </button>

          <button
            type="button"
            onClick={() => setTradeSide("BUY")}
            className="cursor-pointer rounded-lg bg-positive px-5 py-2 text-sm font-semibold text-background transition-colors hover:opacity-90"
          >
            Buy
          </button>

          <button
            type="button"
            onClick={() => setTradeSide("SELL")}
            disabled={!canSell}
            title={canSell ? undefined : "You don't own any shares to sell"}
            className="cursor-pointer rounded-lg bg-negative px-5 py-2 text-sm font-semibold text-background transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Sell
          </button>
        </div>
      </div>

      <p role="alert" className="mt-3 text-sm text-negative empty:hidden">
        {watchlistError}
      </p>

      <TradeModal
        isOpen={tradeSide !== null}
        onClose={() => setTradeSide(null)}
        onSuccess={() => router.refresh()}
        initialSide={tradeSide ?? "BUY"}
        symbol={symbol}
        companyName={companyName}
        logoUrl={logoUrl}
        price={price}
        changePercent={changePercent}
        buyingPower={buyingPower}
        sharesOwned={sharesOwned}
      />
    </div>
  );
}
