import { Briefcase } from "lucide-react";
import Link from "next/link";

import StockRow from "@/components/dashboard/StockRow";
import Card from "@/components/ui/Card";
import { formatCurrency, signColor } from "@/lib/format";

export type HoldingItem = {
  symbol: string;
  quantity: number;
  avgCost: number;
  // Null when the quote couldn't be fetched, distinct from an actual $0 quote.
  last: number | null;
};

type HoldingsProps = {
  items?: HoldingItem[];
};

export default function Holdings({items = []}: HoldingsProps) {
  return (
    <Card className="p-6">
      <h2 className="font-serif text-xl font-semibold text-primary">
        holdings
      </h2>

      {items.length === 0 ? (
        <div className="flex flex-col items-center py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/15">
            <Briefcase size={20} className="text-accent" />
          </div>
          <p className="mt-4 text-sm font-semibold text-primary">
            You don&apos;t own anything yet
          </p>
          <p className="mt-1 text-sm text-secondary">
            Your positions will show up here once you buy your first stock.
          </p>
          <Link
            href="/market"
            className="mt-4 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-background transition-colors hover:bg-accent/90"
          >
            Explore stocks
          </Link>
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-card-border text-secondary">
                <th className="px-2 py-2 sm:px-4 font-medium">symbol</th>
                <th className="px-2 py-2 sm:px-4 font-medium">qty</th>
                <th className="px-2 py-2 sm:px-4 font-medium">avg cost</th>
                <th className="px-2 py-2 sm:px-4 font-medium">last</th>
                <th className="px-2 py-2 sm:px-4 text-right font-medium">market value</th>
                <th className="px-2 py-2 sm:px-4 text-right font-medium">total P/L</th>
              </tr>
            </thead>
            <tbody>
              {items.map(({symbol, quantity, avgCost, last}) => {
                const hasQuote = last !== null;
                const marketValue = hasQuote ? quantity * last : null;
                const totalPL = hasQuote ? marketValue! - quantity * avgCost : null;

                return (
                  <StockRow key={symbol} symbol={symbol} symbolClassName="text-primary">
                    <td className="px-2 py-3 sm:px-4 text-primary">{quantity}</td>
                    <td className="px-2 py-3 sm:px-4 text-primary">{formatCurrency(avgCost)}</td>
                    <td className="px-2 py-3 sm:px-4 text-primary">
                      {hasQuote ? formatCurrency(last) : "—"}
                    </td>
                    <td className="px-2 py-3 sm:px-4 text-right text-primary">
                      {hasQuote ? formatCurrency(marketValue!) : "—"}
                    </td>
                    <td
                      className={`px-2 py-3 sm:px-4 text-right font-medium ${
                        totalPL !== null ? signColor(totalPL) : "text-muted"
                      }`}
                    >
                      {totalPL !== null
                        ? `${totalPL > 0 ? "+" : ""}${formatCurrency(totalPL)}`
                        : "—"}
                    </td>
                  </StockRow>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
