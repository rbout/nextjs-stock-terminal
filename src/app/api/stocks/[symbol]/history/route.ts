import { NextResponse } from "next/server";

import { getQuote } from "@/lib/finnhub";
import { getPriceHistory } from "@/lib/price-history";
import { getCurrentUserId } from "@/lib/session";
import { INVALID_SYMBOL_MESSAGE, SYMBOL_PATTERN } from "@/lib/symbol";

type RouteParams = {
  params: Promise<{ symbol: string }>;
};

// Weekly prices, for the 1Y chart. Daily ones are rendered with the page.
export async function GET(request: Request, { params }: RouteParams) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const symbol = (await params).symbol.toUpperCase();
  if (!SYMBOL_PATTERN.test(symbol)) {
    return NextResponse.json({ error: INVALID_SYMBOL_MESSAGE }, { status: 400 });
  }

  // Check it's real first, so made-up symbols can't use up the Alpha Vantage limit.
  const quote = await getQuote(symbol).catch(() => null);
  const history = quote ? await getPriceHistory(symbol, "WEEKLY") : null;
  if (!history) {
    return NextResponse.json({ error: "Price history isn't available" }, { status: 503 });
  }

  return NextResponse.json(history);
}
