import { NextResponse } from "next/server";
import { z } from "zod";

import { searchSymbols } from "@/lib/finnhub";
import { getCurrentUserId } from "@/lib/session";

const querySchema = z.object({
  q: z.string().trim().min(1).max(40),
});

export async function GET(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({ q: searchParams.get("q") ?? "" });
  if (!parsed.success) {
    return NextResponse.json({ results: [] });
  }

  const results = await searchSymbols(parsed.data.q);
  return NextResponse.json({ results });
}
