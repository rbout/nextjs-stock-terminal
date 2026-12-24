import { Suspense } from "react";

import AboutCompany, { AboutCompanyCard } from "@/components/stock/AboutCompany";
import KeyStats from "@/components/stock/KeyStats";
import MarketNews from "@/components/stock/MarketNews";
import PriceHistoryCard, { PriceHistoryMessage } from "@/components/stock/PriceHistoryCard";
import PriceHistorySection from "@/components/stock/PriceHistorySection";
import StockHeader from "@/components/stock/StockHeader";
import YourPosition, { type Position } from "@/components/stock/YourPosition";
import { getCompanyNews, getCompanyProfile, getKeyMetrics, getQuote } from "@/lib/finnhub";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

type StockDetailPageProps = {
  params: Promise<{ symbol: string }>;
};

export default async function StockDetailPage({params}: StockDetailPageProps) {
  const { symbol: rawSymbol } = await params;
  const symbol = rawSymbol.toUpperCase();

  const userId = await requireUserId();
  const [quote, profile, news, metrics, account] = await Promise.all([
    getQuote(symbol),
    // Optional: only supplies the name, logo and company facts.
    getCompanyProfile(symbol).catch(() => null),
    getCompanyNews(symbol).catch(() => null),
    getKeyMetrics(symbol).catch(() => null),
    prisma.account.findUnique({ where: { userId } }),
  ]);

  const [watchlistItem, holding] = await Promise.all([
    prisma.watchlistItem.findUnique({ where: { userId_symbol: { userId, symbol } } }),
    account ? prisma.holding.findUnique({ where: { accountId_symbol: { accountId: account.id, symbol } } }) : null,
  ]);

  if (!quote) {
    return (
      <main className="flex-1 px-6 py-10 md:px-10">
        <p className="text-secondary">
          &ldquo;{symbol}&rdquo; isn&apos;t a recognized ticker symbol.
        </p>
      </main>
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

      <div className="mt-6">
        <Suspense
          key={symbol}
          fallback={
            <PriceHistoryCard>
              <PriceHistoryMessage>Loading…</PriceHistoryMessage>
            </PriceHistoryCard>
          }
        >
          <PriceHistorySection quote={quote} />
        </Suspense>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <MarketNews items={news} />
          {profile && (
            <Suspense
              key={symbol}
              fallback={<AboutCompanyCard profile={profile} description={null} />}
            >
              <AboutCompany symbol={symbol} profile={profile} />
            </Suspense>
          )}
        </div>

        <div className="space-y-6">
          <YourPosition symbol={symbol} position={position} />
          <KeyStats quote={quote} metrics={metrics} />
        </div>
      </div>
    </main>
  );
}
