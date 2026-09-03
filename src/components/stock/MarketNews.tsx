import Card from "@/components/ui/Card";

export type NewsItem = {
  headline: string;
  source: string;
  timeAgo: string;
};

type MarketNewsProps = {
  items: NewsItem[];
};

export default function MarketNews({items}: MarketNewsProps) {
  return (
    <Card className="p-6">
      <h2 className="font-serif text-xl font-semibold text-primary">
        market news
      </h2>

      <div className="mt-4">
        {items.map((item, i) => (
          <div
            key={i}
            className="flex items-start gap-3 border-b border-card-border py-3 first:pt-0 last:border-none last:pb-0"
          >
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/15 text-xs font-semibold text-accent">
              {item.source.slice(0, 1)}
            </div>
            <div className="min-w-0">
              <p className="text-sm text-primary">{item.headline}</p>
              <p className="mt-1 text-xs text-secondary">
                {item.source} · {item.timeAgo}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
