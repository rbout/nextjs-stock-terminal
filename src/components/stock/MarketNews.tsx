import Card from "@/components/ui/Card";
import type { NewsItem } from "@/lib/finnhub";
import { formatTimeAgo } from "@/lib/format";

type MarketNewsProps = {
  // Null when the news couldn't be fetched.
  items: NewsItem[] | null;
};

export default function MarketNews({items}: MarketNewsProps) {
  return (
    <Card className="p-6">
      <h2 className="font-serif text-xl font-semibold text-primary">
        latest news
      </h2>

      {!items || items.length === 0 ? (
        <p className="mt-4 text-sm text-secondary">
          {items ? "No news in the past week." : "News isn't available right now."}
        </p>
      ) : (
        <div className="mt-4">
          {items.map((item) => (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-start gap-3 border-b border-card-border py-3 first:pt-0 last:border-none last:pb-0"
            >
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/15 text-xs font-semibold text-accent">
                {item.source.slice(0, 1)}
              </div>
              <div className="min-w-0">
                <p className="text-sm text-primary group-hover:underline">{item.headline}</p>
                <p className="mt-1 text-xs text-secondary">
                  {item.source} · {formatTimeAgo(item.publishedAt)}
                </p>
              </div>
            </a>
          ))}
        </div>
      )}
    </Card>
  );
}
