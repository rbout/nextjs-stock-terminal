import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/session";

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const account = await prisma.account.findUnique({ where: { userId } });

  return NextResponse.json({
    cashBalance: (account?.cashBalance ?? 0).toString(),
  });
}
