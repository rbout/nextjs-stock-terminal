import { Briefcase } from "lucide-react";

import Card from "@/components/ui/Card";
import { formatCurrency, signColor } from "@/lib/format";

export type Position = {
  symbol: string;
  quantity: number;
  avgCost: number;
  last: number;
};

type YourPositionProps = {
  symbol: string;
  position: Position | null;
};

export default function YourPosition({symbol, position}: YourPositionProps) {
  return (
    <Card className="p-6">
      <h2 className="font-serif text-xl font-semibold text-primary">
        your position
      </h2>

      {!position ? (
        <div className="flex flex-col items-center py-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/15">
            <Briefcase size={20} className="text-accent" />
          </div>
          <p className="mt-4 text-sm font-semibold text-primary">
            You don&apos;t own any shares
          </p>
          <p className="mt-1 text-sm text-secondary">
            Buy {symbol} to start tracking your position.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-3 text-sm">
          {(() => {
            const marketValue = position.quantity * position.last;
            const totalPL = marketValue - position.quantity * position.avgCost;
            const rows: [string, string, string?][] = [
              ["Shares owned", String(position.quantity)],
              ["Avg cost/share", formatCurrency(position.avgCost)],
              ["Market value", formatCurrency(marketValue)],
              [
                "Total P/L",
                `${totalPL > 0 ? "+" : ""}${formatCurrency(totalPL)}`,
                signColor(totalPL),
              ],
            ];
            return rows.map(([label, value, colorClass]) => (
              <div key={label} className="flex items-center justify-between">
                <span className="text-secondary">{label}</span>
                <span className={`font-medium ${colorClass ?? "text-primary"}`}>
                  {value}
                </span>
              </div>
            ));
          })()}
        </div>
      )}
    </Card>
  );
}
