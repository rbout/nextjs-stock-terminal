import { getQuotes } from "@/lib/finnhub";
import { prisma } from "@/lib/prisma";
import { PORTFOLIO_RANGES, type PortfolioRange } from "@/lib/portfolio-range";

export { PORTFOLIO_RANGES, type PortfolioRange };

export type PortfolioHistoryPoint = {
  date: string;
  totalValue: number;
  netContributions: number;
};

function startOfUTCDate(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export type HoldingWithQuote = {
  symbol: string;
  quantity: number;
  avgCost: number;
  last: number | null;
};

export async function getHoldingsWithQuotes(accountId: string): Promise<HoldingWithQuote[]> {
  const holdings = await prisma.holding.findMany({
    where: { accountId },
    orderBy: { symbol: "asc" },
  });
  if (holdings.length === 0) return [];

  const quotes = await getQuotes(holdings.map((holding) => holding.symbol));

  return holdings.map((holding) => ({
    symbol: holding.symbol,
    quantity: holding.quantity,
    avgCost: Number(holding.avgCost),
    last: quotes.get(holding.symbol)?.price ?? null,
  }));
}

// Gates the chart/% stats on an actual trade, not just a deposit.
export async function hasTraded(accountId: string): Promise<boolean> {
  const trade = await prisma.transaction.findFirst({
    where: { accountId, type: { in: ["BUY", "SELL"] } },
  });
  return trade !== null;
}

// Sum of deposits up to `asOf`. BUY/SELL don't count: they reallocate cash/stock without changing account value.
async function getNetContributions(accountId: string, asOf: Date): Promise<number> {
  const result = await prisma.transaction.aggregate({
    where: { accountId, type: "DEPOSIT", createdAt: { lte: asOf } },
    _sum: { amount: true },
  });
  return Number(result._sum.amount ?? 0);
}

// cashBalance + market value of every holding. Falls back to cost basis if a quote fails.
export async function computeTotalValue(accountId: string): Promise<number> {
  const account = await prisma.account.findUnique({ where: { id: accountId } });
  if (!account) return 0;

  const holdings = await prisma.holding.findMany({ where: { accountId } });
  if (holdings.length === 0) return Number(account.cashBalance);

  const quotes = await getQuotes(holdings.map((holding) => holding.symbol));
  const holdingsValue = holdings.reduce((sum, holding) => {
    const price = quotes.get(holding.symbol)?.price ?? Number(holding.avgCost);
    return sum + holding.quantity * price;
  }, 0);

  return Number(account.cashBalance) + holdingsValue;
}

// Always writes today's snapshot. Called after deposits/trades so it doesn't go stale until tomorrow.
export async function upsertTodaysSnapshot(accountId: string): Promise<number> {
  const now = new Date();
  const today = startOfUTCDate(now);
  const [totalValue, netContributions] = await Promise.all([
    computeTotalValue(accountId),
    getNetContributions(accountId, now),
  ]);

  await prisma.portfolioSnapshot.upsert({
    where: { accountId_date: { accountId, date: today } },
    create: { accountId, date: today, totalValue, netContributions },
    update: { totalValue, netContributions },
  });

  return totalValue;
}

// Creates today's snapshot only if missing. Called on page load rather than a cron job, since there's no scheduler to host.
export async function ensureTodaysSnapshot(accountId: string): Promise<number> {
  const today = startOfUTCDate(new Date());
  const existing = await prisma.portfolioSnapshot.findUnique({
    where: { accountId_date: { accountId, date: today } },
  });
  if (existing) return Number(existing.totalValue);

  return upsertTodaysSnapshot(accountId);
}

function cutoffDateForRange(range: PortfolioRange): Date | null {
  const now = new Date();
  switch (range) {
    case "1M":
      return new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
    case "3M":
      return new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
    case "1Y":
      return new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
    case "All":
      return null;
  }
}

export async function getPortfolioHistory(
  accountId: string,
  range: PortfolioRange
): Promise<PortfolioHistoryPoint[]> {
  const cutoff = cutoffDateForRange(range);

  const snapshots = await prisma.portfolioSnapshot.findMany({
    where: { accountId, ...(cutoff ? { date: { gte: cutoff } } : {}) },
    orderBy: { date: "asc" },
  });

  return snapshots.map((snapshot) => ({
    date: snapshot.date.toISOString(),
    totalValue: Number(snapshot.totalValue),
    netContributions: Number(snapshot.netContributions),
  }));
}

export type PortfolioPerformanceSummary = {
  todaysChangeAmount?: number;
  todaysChangePercent?: number;
  yearToDateChangePercent?: number;
};

function gainOf(snapshot: { totalValue: unknown; netContributions: unknown }): number {
  return Number(snapshot.totalValue) - Number(snapshot.netContributions);
}

// Percentages are gain (value minus deposits) against the value at the start of the window.
export async function getPortfolioPerformanceSummary(
  accountId: string
): Promise<PortfolioPerformanceSummary> {
  const latest = await prisma.portfolioSnapshot.findFirst({
    where: { accountId },
    orderBy: { date: "desc" },
  });
  if (!latest) return {};

  const latestGain = gainOf(latest);

  const yesterday = new Date(latest.date);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const priorDay = await prisma.portfolioSnapshot.findFirst({
    where: { accountId, date: { lte: yesterday } },
    orderBy: { date: "desc" },
  });

  let todaysChangeAmount: number | undefined;
  let todaysChangePercent: number | undefined;
  if (priorDay) {
    const priorValue = Number(priorDay.totalValue);
    todaysChangeAmount = latestGain - gainOf(priorDay);
    todaysChangePercent = priorValue !== 0 ? (todaysChangeAmount / priorValue) * 100 : 0;
  }

  const startOfYear = new Date(Date.UTC(latest.date.getUTCFullYear(), 0, 1));
  const yearStart =
    (await prisma.portfolioSnapshot.findFirst({
      where: { accountId, date: { lte: startOfYear } },
      orderBy: { date: "desc" },
    })) ??
    (await prisma.portfolioSnapshot.findFirst({
      where: { accountId },
      orderBy: { date: "asc" },
    }));

  let yearToDateChangePercent: number | undefined;
  if (yearStart && yearStart.id !== latest.id) {
    const yearStartValue = Number(yearStart.totalValue);
    const ytdChangeAmount = latestGain - gainOf(yearStart);
    yearToDateChangePercent =
      yearStartValue !== 0 ? (ytdChangeAmount / yearStartValue) * 100 : 0;
  }

  return { todaysChangeAmount, todaysChangePercent, yearToDateChangePercent };
}
