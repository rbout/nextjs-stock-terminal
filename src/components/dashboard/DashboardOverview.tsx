"use client";

import { useState } from "react";

import DepositModal from "@/components/dashboard/DepositModal";
import StatCards from "@/components/dashboard/StatCards";

type DashboardOverviewProps = {
  initialCashBalance: number;
};

export default function DashboardOverview({initialCashBalance}: DashboardOverviewProps) {
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [cashBalance, setCashBalance] = useState(initialCashBalance);

  return (
    <>
      {/* Portfolio value equals cash until buy/sell exists — no holdings to add on top of it yet. */}
      <StatCards
        portfolioValue={cashBalance}
        buyingPower={cashBalance}
        onDepositClick={() => setIsDepositModalOpen(true)}
      />
      <DepositModal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        onSuccess={setCashBalance}
      />
    </>
  );
}
