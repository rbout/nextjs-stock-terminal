import DashboardOverview from "@/components/dashboard/DashboardOverview";
import Header from "@/components/dashboard/Header";
import Sidebar from "@/components/dashboard/Sidebar";
import { prisma } from "@/lib/prisma";
import {
  ensureTodaysSnapshot,
  getEarliestSnapshotDate,
  getHoldingsWithQuotes,
  getPortfolioHistory,
  getPortfolioPerformanceSummary,
  hasTraded,
  type PortfolioHistoryPoint,
  type PortfolioPerformanceSummary,
} from "@/lib/portfolio";
import { getCurrentUserId } from "@/lib/session";
import { getWatchlistWithQuotes } from "@/lib/watchlist";

export default async function HomePage() {
  const userId = await getCurrentUserId();
  const [account, watchlistItems] = await Promise.all([
    userId ? prisma.account.findUnique({ where: { userId } }) : null,
    userId ? getWatchlistWithQuotes(userId) : [],
  ]);
  const cashBalance = Number(account?.cashBalance ?? 0);

  let portfolioValue = cashBalance;
  let holdings: Awaited<ReturnType<typeof getHoldingsWithQuotes>> = [];
  let portfolioHistory: PortfolioHistoryPoint[] = [];
  let performanceSummary: PortfolioPerformanceSummary = {};
  let earliestSnapshotDate: string | null = null;
  if (account) {
    [portfolioValue, holdings] = await Promise.all([
      ensureTodaysSnapshot(account.id),
      getHoldingsWithQuotes(account.id),
    ]);
    // Only show the chart/performance stats once there's an actual trade.
    if (await hasTraded(account.id)) {
      [portfolioHistory, performanceSummary, earliestSnapshotDate] = await Promise.all([
        getPortfolioHistory(account.id, "1Y"),
        getPortfolioPerformanceSummary(account.id),
        getEarliestSnapshotDate(account.id),
      ]);
    }
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />

      <div className="flex flex-1 flex-col">
        <Header />

        <main className="flex-1 px-6 py-10 md:px-10">
          <DashboardOverview
            initialCashBalance={cashBalance}
            initialPortfolioValue={portfolioValue}
            initialWatchlistItems={watchlistItems}
            initialPortfolioHistory={portfolioHistory}
            initialEarliestSnapshotDate={earliestSnapshotDate}
            performanceSummary={performanceSummary}
            holdings={holdings}
          />
        </main>
      </div>
    </div>
  );
}
