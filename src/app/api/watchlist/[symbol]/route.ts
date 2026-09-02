import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/session";

type RouteParams = {
  params: Promise<{ symbol: string }>;
};

export async function DELETE(request: Request, { params }: RouteParams) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { symbol } = await params;

  await prisma.watchlistItem.deleteMany({
    where: { userId, symbol: symbol.toUpperCase() },
  });

  return NextResponse.json({ success: true });
}
