import { requireUserId } from "@/lib/session";

export default async function MarketPage() {
  await requireUserId();

  return (
    <main className="flex-1 px-6 py-10 md:px-10">
      <h1 className="font-serif text-3xl font-semibold text-primary">
        Market
      </h1>
      <p className="mt-2 text-secondary">
        Market status pill, search, top gainers/losers/most-active tabs,
        news feed, and economic indicators land here next.
      </p>
    </main>
  );
}
