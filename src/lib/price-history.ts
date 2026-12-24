import {
  AlphaVantageLimitError,
  getDailyTimeSeries,
  getWeeklyTimeSeries,
} from "@/lib/alpha-vantage";
import {
  adjustDaily,
  adjustWeekly,
  hasSuspiciousJump,
  needsRefresh,
  type PricePoint,
  type WeeklyRow,
} from "@/lib/price-series";
import { prisma } from "@/lib/prisma";

type Interval = "DAILY" | "WEEKLY";

export type PriceHistory = {
  points: PricePoint[];
  // True when these are older prices because a refresh failed.
  isStale: boolean;
};

const WEEKS_KEPT = 5 * 53;
const REQUEST_GAP_MS = 1_200;
const LIMIT_BACKOFF_MS = 60 * 60 * 1000;

type RequestState = {
  queue: Promise<unknown>;
  limitedUntil: number;
  inFlight: Map<string, Promise<PricePoint[]>>;
};

// Global because Next bundles pages and API routes separately, each with its own module state.
const globalForRequests = globalThis as unknown as { priceHistoryRequests?: RequestState };
const state = (globalForRequests.priceHistoryRequests ??= {
  queue: Promise.resolve(),
  limitedUntil: 0,
  inFlight: new Map(),
});

// Alpha Vantage allows one request a second, so they run one at a time with a gap.
function enqueue<T>(request: () => Promise<T>): Promise<T> {
  const result = state.queue.then(async () => {
    if (Date.now() < state.limitedUntil) throw new AlphaVantageLimitError("Backing off");
    try {
      return await request();
    } catch (error) {
      if (error instanceof AlphaVantageLimitError && !/per second/i.test(error.message)) {
        state.limitedUntil = Date.now() + LIMIT_BACKOFF_MS;
      }
      throw error;
    }
  });
  state.queue = result
    .catch(() => {})
    .then(() => {
      if (Date.now() >= state.limitedUntil) {
        return new Promise((resolve) => setTimeout(resolve, REQUEST_GAP_MS));
      }
    });
  return result;
}

type SeriesRow = Record<string, string>;

function parseSeries(data: Record<string, unknown>): [string, SeriesRow][] {
  const errorMessage = data["Error Message"];
  // Unknown symbol. Saved as empty so it isn't requested again on every visit.
  if (errorMessage && !/api ?key/i.test(String(errorMessage))) return [];
  const key = Object.keys(data).find((name) => name.includes("Time Series"));
  if (!key) throw new Error("Unexpected Alpha Vantage response");
  return Object.entries(data[key] as Record<string, SeriesRow>).sort(([a], [b]) =>
    a.localeCompare(b)
  );
}

async function save(symbol: string, interval: Interval, points: PricePoint[]) {
  const data = { points, fetchedAt: new Date() };
  await prisma.priceHistory.upsert({
    where: { symbol_interval: { symbol, interval } },
    create: { symbol, interval, ...data },
    update: data,
  });
}

async function refreshWeekly(symbol: string) {
  const rows: WeeklyRow[] = parseSeries(await enqueue(() => getWeeklyTimeSeries(symbol)))
    .slice(-WEEKS_KEPT)
    .map(([date, row]) => ({
      date,
      close: Number(row["4. close"]),
      adjustedClose: Number(row["5. adjusted close"]),
    }));
  const points = adjustWeekly(rows);
  await save(symbol, "WEEKLY", points);
  return { rows, points };
}

async function refreshDaily(symbol: string): Promise<PricePoint[]> {
  let points = parseSeries(await enqueue(() => getDailyTimeSeries(symbol))).map(
    ([date, row]): PricePoint => ({ date, close: Number(row["4. close"]) })
  );
  // Free daily prices aren't split-adjusted. Only the weekly ones show whether a jump was a split.
  if (hasSuspiciousJump(points)) {
    points = adjustDaily(points, (await refreshWeekly(symbol)).rows);
  }
  await save(symbol, "DAILY", points);
  return points;
}

function refresh(symbol: string, interval: Interval): Promise<PricePoint[]> {
  const key = `${symbol}:${interval}`;
  const existing = state.inFlight.get(key);
  if (existing) return existing;

  const request = (
    interval === "DAILY"
      ? refreshDaily(symbol)
      : refreshWeekly(symbol).then(({ points }) => points)
  ).finally(() => state.inFlight.delete(key));
  state.inFlight.set(key, request);
  return request;
}

// Null when there's nothing saved and it can't be fetched.
export async function getPriceHistory(
  symbol: string,
  interval: Interval
): Promise<PriceHistory | null> {
  const saved = await prisma.priceHistory.findUnique({
    where: { symbol_interval: { symbol, interval } },
  });
  const savedPoints = saved ? (saved.points as PricePoint[]) : null;
  if (saved && savedPoints && !needsRefresh(saved.fetchedAt, new Date())) {
    return { points: savedPoints, isStale: false };
  }

  try {
    return { points: await refresh(symbol, interval), isStale: false };
  } catch {
    return savedPoints ? { points: savedPoints, isStale: true } : null;
  }
}
