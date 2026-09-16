import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { getEarliestSnapshotDate, getPortfolioHistory, PORTFOLIO_RANGES } from "@/lib/portfolio";
import { getCurrentUserId } from "@/lib/session";

const querySchema = z.object({
  range: z.enum(PORTFOLIO_RANGES).default("1Y"),
});

export async function GET(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    range: searchParams.get("range") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid range" },
      { status: 400 }
    );
  }

  const account = await prisma.account.findUnique({ where: { userId } });
  if (!account) {
    return NextResponse.json({ points: [], earliestDate: null });
  }

  const [points, earliestDate] = await Promise.all([
    getPortfolioHistory(account.id, parsed.data.range),
    getEarliestSnapshotDate(account.id),
  ]);

  return NextResponse.json({ points, earliestDate });
}
