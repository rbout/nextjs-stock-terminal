import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/session";
import { INVALID_SYMBOL_MESSAGE, SYMBOL_PATTERN } from "@/lib/symbol";

type RouteParams = {
  params: Promise<{ symbol: string }>;
};

export async function DELETE(request: Request, { params }: RouteParams) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const symbol = (await params).symbol.toUpperCase();

  const item = await prisma.watchlistItem.findUnique({
    where: { userId_symbol: { userId, symbol } },
  });
  await prisma.watchlistItem.deleteMany({ where: { userId, symbol } });

  // Lets an undo restore the item's place.
  return NextResponse.json({ createdAt: item?.createdAt ?? null });
}

const restoreSchema = z.object({
  createdAt: z.iso.datetime().nullable(),
});

// Undoes a removal, without needing a quote.
export async function PUT(request: Request, { params }: RouteParams) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const symbol = (await params).symbol.toUpperCase();
  if (!SYMBOL_PATTERN.test(symbol)) {
    return NextResponse.json({ error: INVALID_SYMBOL_MESSAGE }, { status: 400 });
  }

  const parsed = restoreSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const createdAt = parsed.data.createdAt ? new Date(parsed.data.createdAt) : new Date();
  await prisma.watchlistItem.upsert({
    where: { userId_symbol: { userId, symbol } },
    create: { userId, symbol, createdAt },
    update: {},
  });

  return NextResponse.json({ success: true });
}
