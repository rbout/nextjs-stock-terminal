import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { upsertTodaysSnapshot } from "@/lib/portfolio";
import { getCurrentUserId } from "@/lib/session";

const depositSchema = z.object({
  amount: z
    .number()
    .finite()
    .min(0.01, "Amount must be at least $0.01")
    .max(1_000_000, "Amount must be $1,000,000 or less"),
});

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

  const parsed = depositSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  // Normalize to cents server-side: never trust the client's float formatting for money.
  const amount = parsed.data.amount.toFixed(2);

  const account = await prisma.$transaction(async (tx) => {
    const account = await tx.account.upsert({
      where: { userId },
      create: { userId, cashBalance: amount },
      update: { cashBalance: { increment: amount } },
    });

    await tx.transaction.create({
      data: { accountId: account.id, type: "DEPOSIT", amount },
    });

    return account;
  });

  await upsertTodaysSnapshot(account.id);

  return NextResponse.json(
    { cashBalance: account.cashBalance.toString() },
    { status: 200 }
  );
}
