import { NextResponse } from "next/server";
import { z } from "zod";

import { getQuotes } from "@/lib/finnhub";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/session";
import { getWatchlistWithQuotes } from "@/lib/watchlist";

const addSymbolSchema = z.object({
  symbol: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{1,5}$/, "Enter a valid ticker symbol (e.g. AAPL)"),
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
  const quotes = await getQuotes([symbol]);
  if (!quotes.has(symbol)) {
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

  const quote = quotes.get(symbol);
  return NextResponse.json(
    {
      item: {
        symbol,
        last: quote?.price ?? null,
        todaysChangePercent: quote?.changePercent ?? null,
      },
    },
    { status: 201 }
  );
}
