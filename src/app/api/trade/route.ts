import { NextResponse } from "next/server";
import { z } from "zod";

import { getQuotes } from "@/lib/finnhub";
import { prisma } from "@/lib/prisma";
import { upsertTodaysSnapshot } from "@/lib/portfolio";
import { getCurrentUserId } from "@/lib/session";

const tradeSchema = z.object({
  type: z.enum(["BUY", "SELL"]),
  symbol: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{1,5}$/, "Enter a valid ticker symbol (e.g. AAPL)"),
  quantity: z.number().int().positive().max(1_000_000, "Quantity is too large"),
});

// Expected, user-facing failures, distinct from a real server error below.
class TradeError extends Error {}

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

  const parsed = tradeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { type, symbol, quantity } = parsed.data;

  const account = await prisma.account.findUnique({ where: { userId } });
  if (!account) {
    return NextResponse.json(
      { error: "Deposit funds before trading" },
      { status: 400 }
    );
  }

  // Same validate-by-quote pattern as the watchlist: confirms the symbol and gets the fill price in one call.
  const quotes = await getQuotes([symbol]);
  const quote = quotes.get(symbol);
  if (!quote) {
    return NextResponse.json(
      { error: `${symbol} isn't a recognized ticker symbol` },
      { status: 400 }
    );
  }

  const price = quote.price;
  const amount = Number((quantity * price).toFixed(2));

  try {
    await prisma.$transaction(async (tx) => {
      const holding = await tx.holding.findUnique({
        where: { accountId_symbol: { accountId: account.id, symbol } },
      });

      if (type === "BUY") {
        if (amount > Number(account.cashBalance)) {
          throw new TradeError("Insufficient buying power");
        }

        await tx.account.update({
          where: { id: account.id },
          data: { cashBalance: { decrement: amount } },
        });

        if (holding) {
          const newQuantity = holding.quantity + quantity;
          const newAvgCost =
            (holding.quantity * Number(holding.avgCost) + quantity * price) / newQuantity;
          await tx.holding.update({
            where: { id: holding.id },
            data: { quantity: newQuantity, avgCost: newAvgCost.toFixed(4) },
          });
        } else {
          await tx.holding.create({
            data: { accountId: account.id, symbol, quantity, avgCost: price.toFixed(4) },
          });
        }
      } else {
        if (!holding || holding.quantity < quantity) {
          throw new TradeError("You don't own enough shares to sell that many");
        }

        await tx.account.update({
          where: { id: account.id },
          data: { cashBalance: { increment: amount } },
        });

        const remainingQuantity = holding.quantity - quantity;
        if (remainingQuantity === 0) {
          await tx.holding.delete({ where: { id: holding.id } });
        } else {
          await tx.holding.update({
            where: { id: holding.id },
            data: { quantity: remainingQuantity },
          });
        }
      }

      await tx.transaction.create({
        data: {
          accountId: account.id,
          type,
          amount,
          symbol,
          quantity,
          pricePerShare: price.toFixed(4),
        },
      });
    });
  } catch (error) {
    if (error instanceof TradeError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }

  await upsertTodaysSnapshot(account.id);

  const updatedAccount = await prisma.account.findUnique({ where: { id: account.id } });

  return NextResponse.json(
    {
      type,
      symbol,
      quantity,
      pricePerShare: price,
      cashBalance: updatedAccount?.cashBalance.toString() ?? "0",
    },
    { status: 201 }
  );
}
