import { SYMBOL_PATTERN } from "@/lib/symbol";

const BASE_URL = "https://finnhub.io/api/v1";

// Free tier: 60 req/min, no daily cap, used for quotes unlike Alpha Vantage.
function getApiKey(): string {
  const key = process.env.FINNHUB_API_KEY;
  if (!key) {
    throw new Error("Missing FINNHUB_API_KEY. Add your key to .env.");
  }
  return key;
}

type FinnhubQuoteResponse = {
  c: number; // current price
  d: number | null; // change
  dp: number | null; // percent change
  h: number; // day high
  l: number; // day low
  o: number; // day open
  pc: number; // previous close
  t: number; // quote timestamp (unix seconds)
};

export type Quote = {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  // Null when Finnhub reports 0, i.e. no trades yet.
  open: number | null;
  dayHigh: number | null;
  dayLow: number | null;
  previousClose: number | null;
  tradedAt: Date;
};

// All-zeros is Finnhub's response for an unrecognized symbol.
function isUnknownSymbol(data: FinnhubQuoteResponse): boolean {
  return data.c === 0 && data.h === 0 && data.l === 0 && data.pc === 0;
}

export async function getQuote(symbol: string): Promise<Quote | null> {
  const apiKey = getApiKey();
  const url = new URL(`${BASE_URL}/quote`);
  url.searchParams.set("symbol", symbol);
  url.searchParams.set("token", apiKey);

  const res = await fetch(url.toString(), {
    next: { revalidate: 60 },
  });

  if (!res.ok) {
    throw new Error(`Finnhub request failed: ${res.status}`);
  }

  const data = (await res.json()) as FinnhubQuoteResponse;
  if (isUnknownSymbol(data)) return null;

  return {
    symbol,
    price: data.c,
    change: data.d ?? 0,
    changePercent: data.dp ?? 0,
    open: data.o || null,
    dayHigh: data.h || null,
    dayLow: data.l || null,
    previousClose: data.pc || null,
    tradedAt: data.t ? new Date(data.t * 1000) : new Date(),
  };
}

// No batch endpoint on the free tier, so this is N parallel requests.
export async function getQuotes(symbols: string[]): Promise<Map<string, Quote>> {
  const results = await Promise.allSettled(symbols.map(getQuote));

  const quotes = new Map<string, Quote>();
  results.forEach((result, i) => {
    if (result.status === "fulfilled" && result.value) {
      quotes.set(symbols[i], result.value);
    }
  });

  return quotes;
}

type FinnhubProfileResponse = {
  name?: string;
  ticker?: string;
  exchange?: string;
  logo?: string;
  finnhubIndustry?: string;
  ipo?: string;
  weburl?: string;
};

export type CompanyProfile = {
  name: string;
  exchange: string | null;
  logoUrl: string | null;
  industry: string | null;
  listedOn: string | null; // YYYY-MM-DD
  websiteUrl: string | null;
};

// Name/exchange/logo rarely change, so this is cached far longer than a quote.
export async function getCompanyProfile(symbol: string): Promise<CompanyProfile | null> {
  const apiKey = getApiKey();
  const url = new URL(`${BASE_URL}/stock/profile2`);
  url.searchParams.set("symbol", symbol);
  url.searchParams.set("token", apiKey);

  const res = await fetch(url.toString(), {
    next: { revalidate: 86_400 },
  });

  if (!res.ok) {
    throw new Error(`Finnhub request failed: ${res.status}`);
  }

  const data = (await res.json()) as FinnhubProfileResponse;
  if (!data.name) return null;

  return {
    name: data.name,
    exchange: data.exchange ?? null,
    logoUrl: data.logo || null,
    industry: data.finnhubIndustry && data.finnhubIndustry !== "N/A" ? data.finnhubIndustry : null,
    listedOn: /^\d{4}-\d{2}-\d{2}$/.test(data.ipo ?? "") ? data.ipo! : null,
    websiteUrl: data.weburl && /^https?:\/\//.test(data.weburl) ? data.weburl : null,
  };
}

type FinnhubMetricResponse = {
  metric?: Record<string, number | string | null | undefined>;
};

export type KeyMetrics = {
  yearHigh: number | null;
  yearLow: number | null;
  averageVolume: number | null;
  marketCap: number | null;
  peRatio: number | null;
  dividendYieldPercent: number | null;
};

export async function getKeyMetrics(symbol: string): Promise<KeyMetrics> {
  const apiKey = getApiKey();
  const url = new URL(`${BASE_URL}/stock/metric`);
  url.searchParams.set("symbol", symbol);
  url.searchParams.set("metric", "all");
  url.searchParams.set("token", apiKey);

  const res = await fetch(url.toString(), {
    next: { revalidate: 3600 },
  });

  if (!res.ok) {
    throw new Error(`Finnhub request failed: ${res.status}`);
  }

  const { metric = {} } = (await res.json()) as FinnhubMetricResponse;
  // `scale` because Finnhub reports volume and market cap in millions.
  const read = (key: string, scale = 1) => {
    const value = metric[key];
    return typeof value === "number" ? value * scale : null;
  };

  return {
    yearHigh: read("52WeekHigh"),
    yearLow: read("52WeekLow"),
    averageVolume: read("10DayAverageTradingVolume", 1_000_000),
    marketCap: read("marketCapitalization", 1_000_000),
    peRatio: read("peTTM"),
    dividendYieldPercent: read("currentDividendYieldTTM"),
  };
}

type FinnhubSearchResponse = {
  result: { symbol: string; displaySymbol: string; description: string }[];
};

export type SymbolSearchResult = {
  symbol: string;
  name: string;
};

// US listings only, minus formats the app can't trade (e.g. warrants).
export async function searchSymbols(query: string): Promise<SymbolSearchResult[]> {
  const apiKey = getApiKey();
  const url = new URL(`${BASE_URL}/search`);
  url.searchParams.set("q", query);
  url.searchParams.set("exchange", "US");
  url.searchParams.set("token", apiKey);

  const res = await fetch(url.toString(), {
    next: { revalidate: 3600 },
  });

  if (!res.ok) {
    throw new Error(`Finnhub request failed: ${res.status}`);
  }

  const data = (await res.json()) as FinnhubSearchResponse;

  // Finnhub can list a symbol twice under slightly different names.
  const seen = new Set<string>();
  return data.result
    .filter(({ displaySymbol }) => {
      if (!SYMBOL_PATTERN.test(displaySymbol) || seen.has(displaySymbol)) return false;
      seen.add(displaySymbol);
      return true;
    })
    .slice(0, 8)
    .map((item) => ({ symbol: item.displaySymbol, name: item.description }));
}

type FinnhubNewsResponse = {
  id: number;
  datetime: number; // unix seconds
  headline: string;
  source: string;
  url: string;
}[];

export type NewsItem = {
  id: number;
  headline: string;
  source: string;
  url: string;
  publishedAt: Date;
};

const NEWS_WINDOW_DAYS = 7;

function toDateParam(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// Newest first.
export async function getCompanyNews(symbol: string, limit = 5): Promise<NewsItem[]> {
  const apiKey = getApiKey();
  const now = new Date();
  const from = new Date(now.getTime() - NEWS_WINDOW_DAYS * 86_400_000);
  const url = new URL(`${BASE_URL}/company-news`);
  url.searchParams.set("symbol", symbol);
  url.searchParams.set("from", toDateParam(from));
  url.searchParams.set("to", toDateParam(now));
  url.searchParams.set("token", apiKey);

  const res = await fetch(url.toString(), {
    next: { revalidate: 900 },
  });

  if (!res.ok) {
    throw new Error(`Finnhub request failed: ${res.status}`);
  }

  const data = (await res.json()) as FinnhubNewsResponse;

  return data
    .filter((item) => item.headline && /^https?:\/\//.test(item.url))
    .sort((a, b) => b.datetime - a.datetime)
    .slice(0, limit)
    .map((item) => ({
      id: item.id,
      headline: item.headline,
      source: item.source,
      url: item.url,
      publishedAt: new Date(item.datetime * 1000),
    }));
}
