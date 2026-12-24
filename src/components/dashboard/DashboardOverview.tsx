"use client";

import { useState } from "react";

import AddStockModal from "@/components/dashboard/AddStockModal";
import DepositModal from "@/components/dashboard/DepositModal";
import Holdings, { type HoldingItem } from "@/components/dashboard/Holdings";
import PortfolioPerformance from "@/components/dashboard/PortfolioPerformance";
import StatCards from "@/components/dashboard/StatCards";
import { STOCK_SEARCH_INPUT_ID } from "@/components/dashboard/StockSearch";
import { useWatchlist } from "@/components/dashboard/useWatchlist";
import Watchlist, { type WatchlistItem } from "@/components/dashboard/Watchlist";
import type { PortfolioHistoryPoint, PortfolioPerformanceSummary } from "@/lib/portfolio";

type DashboardOverviewProps = {
  initialCashBalance: number;
  initialPortfolioValue: number;
  initialWatchlistItems: WatchlistItem[];
  portfolioHistory: PortfolioHistoryPoint[];
  performanceSummary: PortfolioPerformanceSummary;
  holdings: HoldingItem[];
};

export default function DashboardOverview({initialCashBalance, initialPortfolioValue, initialWatchlistItems, portfolioHistory, performanceSummary, holdings}: DashboardOverviewProps) {
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [isAddStockModalOpen, setIsAddStockModalOpen] = useState(false);
  const [cashBalance, setCashBalance] = useState(initialCashBalance);
  const watchlist = useWatchlist(initialWatchlistItems);
  // Tracked separately so a deposit can update portfolioValue via cashBalance alone, no server round trip.
  const [holdingsValue] = useState(initialPortfolioValue - initialCashBalance);
  const portfolioValue = cashBalance + holdingsValue;

  function handleMakeTrade() {
    if (cashBalance <= 0) {
      setIsDepositModalOpen(true);
    } else {
      document.getElementById(STOCK_SEARCH_INPUT_ID)?.focus();
    }
  }

  return (
    <>
      <StatCards
        portfolioValue={portfolioValue}
        buyingPower={cashBalance}
        todaysChangeAmount={performanceSummary.todaysChangeAmount}
        todaysChangePercent={performanceSummary.todaysChangePercent}
        yearToDateChangePercent={performanceSummary.yearToDateChangePercent}
        onDepositClick={() => setIsDepositModalOpen(true)}
      />

      <div className="mt-6">
        <PortfolioPerformance
          history={portfolioHistory}
          currentValue={portfolioValue}
          newDeposits={cashBalance - initialCashBalance}
          onMakeTrade={handleMakeTrade}
        />
      </div>

      {/* A container query, because the sidebar can collapse. */}
      <div className="@container mt-6">
        <div className="grid grid-cols-1 gap-6 @5xl:grid-cols-[auto_minmax(0,1fr)]">
          <Watchlist
            items={watchlist.items}
            notice={watchlist.notice}
            onAddStock={() => setIsAddStockModalOpen(true)}
            onRemove={watchlist.remove}
            onUndo={watchlist.undo}
          />
          <Holdings items={holdings} />
        </div>
      </div>

      <DepositModal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        onSuccess={setCashBalance}
      />

      <AddStockModal
        isOpen={isAddStockModalOpen}
        onClose={() => setIsAddStockModalOpen(false)}
        onAdded={watchlist.add}
      />
    </>
  );
}
