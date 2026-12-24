import PriceChart from "@/components/stock/PriceChart";
import type { Quote } from "@/lib/finnhub";
import { getPriceHistory } from "@/lib/price-history";
import { toMarketDate } from "@/lib/price-series";

// Separate from the page so it can stream in: Alpha Vantage can be slow.
export default async function PriceHistorySection({quote}: {quote: Quote}) {
  const daily = await getPriceHistory(quote.symbol, "DAILY").catch(() => null);

  return (
    <PriceChart
      symbol={quote.symbol}
      daily={daily}
      current={{ date: toMarketDate(quote.tradedAt), close: quote.price }}
    />
  );
}
