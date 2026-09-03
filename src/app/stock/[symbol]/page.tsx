import Header from "@/components/dashboard/Header";
import Sidebar from "@/components/dashboard/Sidebar";
import KeyStats from "@/components/stock/KeyStats";
import MarketNews, { type NewsItem } from "@/components/stock/MarketNews";
import StockHeader from "@/components/stock/StockHeader";
import YourPosition, { type Position } from "@/components/stock/YourPosition";
import { getCompanyProfile, getQuote } from "@/lib/finnhub";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/session";

// TODO: real news via Alpha Vantage once there's a caching plan, since this page gets hit too often for the 25/day budget.
const MOCK_NEWS: NewsItem[] = [
  { headline: "Fed signals rate path unchanged after latest meeting", source: "Reuters", timeAgo: "2h ago" },
  { headline: "Chipmakers rally as AI demand outlook improves", source: "Bloomberg", timeAgo: "4h ago" },
  { headline: "Retail sales data beats expectations for June", source: "CNBC", timeAgo: "6h ago" },
];

type StockDetailPageProps = {
  params: Promise<{ symbol: string }>;
};

export default async function StockDetailPage({params}: StockDetailPageProps) {
  const { symbol: rawSymbol } = await params;
  const symbol = rawSymbol.toUpperCase();

  const userId = await getCurrentUserId();
  const [quote, profile, account] = await Promise.all([
    getQuote(symbol),
    getCompanyProfile(symbol),
    userId ? prisma.account.findUnique({ where: { userId } }) : null,
  ]);

  const [watchlistItem, holding] = await Promise.all([
    userId ? prisma.watchlistItem.findUnique({ where: { userId_symbol: { userId, symbol } } }) : null,
    account ? prisma.holding.findUnique({ where: { accountId_symbol: { accountId: account.id, symbol } } }) : null,
  ]);

  if (!quote) {
    return (
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex flex-1 flex-col">
          <Header />
          <main className="flex-1 px-6 py-10 md:px-10">
            <p className="text-secondary">
              &ldquo;{symbol}&rdquo; isn&apos;t a recognized ticker symbol.
            </p>
          </main>
        </div>
      </div>
    );
  }

  const position: Position | null = holding
    ? {
        symbol,
        quantity: holding.quantity,
        avgCost: Number(holding.avgCost),
        last: quote.price,
      }
    : null;

  return (
    <div className="flex min-h-screen">
      <Sidebar />

      <div className="flex flex-1 flex-col">
        <Header />

        <main className="flex-1 px-6 py-10 md:px-10">
          <StockHeader
            symbol={symbol}
            companyName={profile?.name ?? symbol}
            exchange={profile?.exchange ?? null}
            logoUrl={profile?.logoUrl ?? null}
            price={quote.price}
            change={quote.change}
            changePercent={quote.changePercent}
            initialIsWatchlisted={watchlistItem !== null}
            sharesOwned={holding?.quantity ?? 0}
            buyingPower={Number(account?.cashBalance ?? 0)}
          />

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <MarketNews items={MOCK_NEWS} />

            <div className="space-y-6">
              <YourPosition symbol={symbol} position={position} />
              <KeyStats />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
