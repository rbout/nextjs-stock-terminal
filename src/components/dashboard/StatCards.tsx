"use client";

import Card from "@/components/ui/Card";
import { formatCurrency, formatPercent, signColor } from "@/lib/format";

type StatCardsProps = {
  portfolioValue?: number;
  yearToDateChangePercent?: number;
  todaysChangeAmount?: number;
  todaysChangePercent?: number;
  buyingPower?: number;
  onDepositClick?: () => void;
};

export default function StatCards({
  portfolioValue = 0,
  yearToDateChangePercent,
  todaysChangeAmount,
  todaysChangePercent,
  buyingPower = 0,
  onDepositClick,
}: StatCardsProps) {
  const hasTodaysChange = todaysChangeAmount !== undefined && todaysChangePercent !== undefined;

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
      <Card className="p-6">
        <p className="text-sm text-secondary">Portfolio Value</p>
        <p className="mt-2 font-serif text-3xl font-semibold text-primary">
          {formatCurrency(portfolioValue)}
        </p>
        <p className="mt-2 text-sm text-muted">
          {yearToDateChangePercent !== undefined
            ? `${formatPercent(yearToDateChangePercent)} year-to-date`
            : portfolioValue > 0
              ? "Make some trades"
              : "Deposit funds to get started"}
        </p>
      </Card>

      <Card className="p-6">
        <p className="text-sm text-secondary">Today&apos;s Change</p>
        <p
          className={`mt-2 font-serif text-3xl font-semibold ${
            hasTodaysChange ? signColor(todaysChangeAmount!) : "text-primary"
          }`}
        >
          {hasTodaysChange
            ? `${todaysChangeAmount! > 0 ? "+" : ""}${formatCurrency(todaysChangeAmount!)}`
            : formatCurrency(0)}
        </p>
        <p className="mt-2 text-sm text-muted">
          {hasTodaysChange
            ? `${formatPercent(todaysChangePercent!)} today`
            : "No activity yet"}
        </p>
      </Card>

      <Card className="p-6">
        <p className="text-sm text-secondary">Buying power</p>
        <p className="mt-2 font-serif text-3xl font-semibold text-primary">
          {formatCurrency(buyingPower)}
        </p>
        <button
          type="button"
          onClick={onDepositClick}
          className="mt-3 cursor-pointer rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-background transition-colors hover:bg-accent/90"
        >
          Deposit funds
        </button>
      </Card>
    </div>
  );
}
