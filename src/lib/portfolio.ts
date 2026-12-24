import { getQuotes } from "@/lib/finnhub";
import { prisma } from "@/lib/prisma";
import { cutoffDateForRange, PORTFOLIO_RANGES, type PortfolioRange } from "@/lib/portfolio-range";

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

type PortfolioValuation = {
  totalValue: number;
  // False if any holding fell back to cost basis.
  isFullyQuoted: boolean;
};

// cashBalance + market value of every holding. Falls back to cost basis if a quote fails.
async function computeValuation(accountId: string): Promise<PortfolioValuation> {
  const account = await prisma.account.findUnique({ where: { id: accountId } });
  if (!account) return { totalValue: 0, isFullyQuoted: true };

  const holdings = await prisma.holding.findMany({ where: { accountId } });
  if (holdings.length === 0) {
    return { totalValue: Number(account.cashBalance), isFullyQuoted: true };
  }

  const quotes = await getQuotes(holdings.map((holding) => holding.symbol));
  const holdingsValue = holdings.reduce((sum, holding) => {
    const price = quotes.get(holding.symbol)?.price ?? Number(holding.avgCost);
    return sum + holding.quantity * price;
  }, 0);

  return {
    totalValue: Number(account.cashBalance) + holdingsValue,
    isFullyQuoted: holdings.every((holding) => quotes.has(holding.symbol)),
  };
}

async function writeTodaysSnapshot(accountId: string, totalValue: number): Promise<void> {
  const now = new Date();
  const today = startOfUTCDate(now);
  const netContributions = await getNetContributions(accountId, now);

  await prisma.portfolioSnapshot.upsert({
    where: { accountId_date: { accountId, date: today } },
    create: { accountId, date: today, totalValue, netContributions },
    update: { totalValue, netContributions },
  });
}

// Always writes today's snapshot. Called after deposits/trades.
export async function upsertTodaysSnapshot(accountId: string): Promise<number> {
  const { totalValue } = await computeValuation(accountId);
  await writeTodaysSnapshot(accountId, totalValue);
  return totalValue;
}

// Updates today's snapshot. Called on page load rather than a cron job, since there's no scheduler to host.
export async function refreshTodaysSnapshot(accountId: string): Promise<number> {
  const { totalValue, isFullyQuoted } = await computeValuation(accountId);

  // Keep today's earlier value over a cost-basis guess.
  if (!isFullyQuoted) {
    const existing = await prisma.portfolioSnapshot.findUnique({
      where: { accountId_date: { accountId, date: startOfUTCDate(new Date()) } },
    });
    if (existing) return Number(existing.totalValue);
  }

  await writeTodaysSnapshot(accountId, totalValue);
  return totalValue;
}

export async function getEarliestSnapshotDate(accountId: string): Promise<string | null> {
  const earliest = await prisma.portfolioSnapshot.findFirst({
    where: { accountId },
    orderBy: { date: "asc" },
  });
  return earliest ? earliest.date.toISOString() : null;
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

  // First day: measure from deposits.
  const priorValue = Number(priorDay ? priorDay.totalValue : latest.netContributions);
  const todaysChangeAmount = latestGain - (priorDay ? gainOf(priorDay) : 0);
  const todaysChangePercent = priorValue !== 0 ? (todaysChangeAmount / priorValue) * 100 : 0;

  const startOfYear = new Date(Date.UTC(latest.date.getUTCFullYear(), 0, 1));
  const yearStart = await prisma.portfolioSnapshot.findFirst({
    where: { accountId, date: { lte: startOfYear } },
    orderBy: { date: "desc" },
  });

  let yearStartValue: number;
  let yearStartGain: number;
  if (yearStart) {
    yearStartValue = Number(yearStart.totalValue);
    yearStartGain = gainOf(yearStart);
  } else {
    // Opened this year: measure from the first day's deposits.
    const first = await prisma.portfolioSnapshot.findFirst({
      where: { accountId },
      orderBy: { date: "asc" },
    });
    yearStartValue = Number(first?.netContributions ?? 0);
    yearStartGain = 0;
  }
  const yearToDateChangePercent =
    yearStartValue !== 0 ? ((latestGain - yearStartGain) / yearStartValue) * 100 : 0;

  return { todaysChangeAmount, todaysChangePercent, yearToDateChangePercent };
}
