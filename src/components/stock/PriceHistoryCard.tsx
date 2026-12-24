import Card from "@/components/ui/Card";

type PriceHistoryCardProps = {
  actions?: React.ReactNode;
  children: React.ReactNode;
};

export default function PriceHistoryCard({actions, children}: PriceHistoryCardProps) {
  return (
    <Card className="p-6">
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-xl font-semibold text-primary">
          price history
        </h2>
        {actions}
      </div>
      {children}
    </Card>
  );
}

// Same height as the chart, so the page doesn't jump when it loads.
export function PriceHistoryMessage({children}: {children: React.ReactNode}) {
  return (
    <p className="flex h-[316px] items-center justify-center text-sm text-secondary">
      {children}
    </p>
  );
}
