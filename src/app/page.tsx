import DashboardOverview from "@/components/dashboard/DashboardOverview";
import Header from "@/components/dashboard/Header";
import Sidebar from "@/components/dashboard/Sidebar";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/session";
import { getWatchlistWithQuotes } from "@/lib/watchlist";

export default async function HomePage() {
  const userId = await getCurrentUserId();
  const [account, watchlistItems] = await Promise.all([
    userId ? prisma.account.findUnique({ where: { userId } }) : null,
    userId ? getWatchlistWithQuotes(userId) : [],
  ]);
  const cashBalance = Number(account?.cashBalance ?? 0);

  return (
    <div className="flex min-h-screen">
      <Sidebar />

      <div className="flex flex-1 flex-col">
        <Header />

        <main className="flex-1 px-6 py-10 md:px-10">
          <DashboardOverview
            initialCashBalance={cashBalance}
            initialWatchlistItems={watchlistItems}
          />
        </main>
      </div>
    </div>
  );
}
