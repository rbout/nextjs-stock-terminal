import { NextResponse } from "next/server";
import { z } from "zod";

import { getQuote, type Quote } from "@/lib/finnhub";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/session";
import { INVALID_SYMBOL_MESSAGE, SYMBOL_PATTERN } from "@/lib/symbol";
import { getWatchlistWithQuotes } from "@/lib/watchlist";

const addSymbolSchema = z.object({
  symbol: z
    .string()
    .trim()
    .toUpperCase()
    .regex(SYMBOL_PATTERN, INVALID_SYMBOL_MESSAGE),
});

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const items = await getWatchlistWithQuotes(userId);

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }

  const parsed = addSymbolSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { symbol } = parsed.data;

  // Confirm it's a real symbol before letting someone add it.
  let quote: Quote | null;
  try {
    quote = await getQuote(symbol);
  } catch {
    // Finnhub failed, so we can't tell if the symbol is real.
    return NextResponse.json(
      { error: `Couldn't get a price for ${symbol} right now. Please try again in a moment.` },
      { status: 503 }
    );
  }
  if (!quote) {
    return NextResponse.json(
      { error: `${symbol} isn't a recognized ticker symbol` },
      { status: 400 }
    );
  }

  const existing = await prisma.watchlistItem.findUnique({
    where: { userId_symbol: { userId, symbol } },
  });
  if (existing) {
    return NextResponse.json(
      { error: `${symbol} is already on your watchlist` },
      { status: 409 }
    );
  }

  await prisma.watchlistItem.create({ data: { userId, symbol } });

  return NextResponse.json(
    {
      item: {
        symbol,
        last: quote.price,
        todaysChangePercent: quote.changePercent,
      },
    },
    { status: 201 }
  );
}
