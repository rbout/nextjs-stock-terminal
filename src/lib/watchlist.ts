import { getQuotes } from "@/lib/finnhub";
import { prisma } from "@/lib/prisma";

export type WatchlistItemWithQuote = {
  symbol: string;
  last: number | null;
  todaysChangePercent: number | null;
};

// Shared by the GET route and the server-rendered dashboard.
export async function getWatchlistWithQuotes(
  userId: string
): Promise<WatchlistItemWithQuote[]> {
  const items = await prisma.watchlistItem.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
  });

  const quotes = await getQuotes(items.map((item) => item.symbol));

  return items.map((item) => {
    const quote = quotes.get(item.symbol);
    return {
      symbol: item.symbol,
      last: quote?.price ?? null,
      todaysChangePercent: quote?.changePercent ?? null,
    };
  });
}
