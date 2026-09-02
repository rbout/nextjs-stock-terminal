"use client";

import { useState } from "react";

import AddStockModal from "@/components/dashboard/AddStockModal";
import DepositModal from "@/components/dashboard/DepositModal";
import StatCards from "@/components/dashboard/StatCards";
import Watchlist, { type WatchlistItem } from "@/components/dashboard/Watchlist";

type DashboardOverviewProps = {
  initialCashBalance: number;
  initialWatchlistItems: WatchlistItem[];
};

export default function DashboardOverview({initialCashBalance, initialWatchlistItems}: DashboardOverviewProps) {
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [isAddStockModalOpen, setIsAddStockModalOpen] = useState(false);
  const [cashBalance, setCashBalance] = useState(initialCashBalance);
  const [watchlistItems, setWatchlistItems] = useState(initialWatchlistItems);

  return (
    <>
      {/* Portfolio value = cash until buy/sell exists. */}
      <StatCards
        portfolioValue={cashBalance}
        buyingPower={cashBalance}
        onDepositClick={() => setIsDepositModalOpen(true)}
      />

      <div className="mt-6">
        <Watchlist
          items={watchlistItems}
          onAddStock={() => setIsAddStockModalOpen(true)}
        />
      </div>

      <DepositModal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        onSuccess={setCashBalance}
      />

      <AddStockModal
        isOpen={isAddStockModalOpen}
        onClose={() => setIsAddStockModalOpen(false)}
        onAdded={(item) => setWatchlistItems((items) => [...items, item])}
      />
    </>
  );
}
