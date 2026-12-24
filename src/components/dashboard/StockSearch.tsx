"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export const STOCK_SEARCH_INPUT_ID = "stock-search";

type SearchResult = {
  symbol: string;
  name: string;
};

// `query` is what the items are for, which can lag behind the input.
type ResultSet = {
  query: string;
  items: SearchResult[];
};

const NO_RESULTS: ResultSet = { query: "", items: [] };
const DEBOUNCE_MS = 250;

async function fetchResults(query: string): Promise<SearchResult[]> {
  const response = await fetch(`/api/stocks/search?q=${encodeURIComponent(query)}`);
  if (!response.ok) return [];
  const data = await response.json();
  return data.results ?? [];
}

export default function StockSearch() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState("");
  const [resultSet, setResultSet] = useState<ResultSet>(NO_RESULTS);
  const results = resultSet.items;
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    const trimmed = query.trim();
    // Nothing to fetch: results were already cleared by the change handler.
    if (trimmed.length === 0) return;

    let isStale = false;
    const timeout = setTimeout(async () => {
      try {
        const items = await fetchResults(trimmed);
        if (isStale) return;
        setResultSet({ query: trimmed, items });
        setActiveIndex(-1);
      } catch {
        // A failed search just leaves the dropdown empty, not worth surfacing an error for.
      }
    }, DEBOUNCE_MS);

    return () => {
      isStale = true;
      clearTimeout(timeout);
    };
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  function goToSymbol(symbol: string) {
    router.push(`/stock/${encodeURIComponent(symbol.toUpperCase())}`);
    setQuery("");
    setResultSet(NO_RESULTS);
    setIsOpen(false);
  }

  async function goToBestMatch(input: HTMLInputElement) {
    const trimmed = query.trim();
    if (trimmed.length === 0) return;

    // Enter can beat the debounced search, leaving old results.
    const matches =
      resultSet.query === trimmed ? results : await fetchResults(trimmed).catch(() => []);
    // The input changed during the lookup.
    if (input.value.trim() !== trimmed) return;

    const exactMatch = matches.find((result) => result.symbol === trimmed.toUpperCase());
    // No match: let the stock page decide if it's real.
    goToSymbol((exactMatch ?? matches[0])?.symbol ?? trimmed);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setIsOpen(false);
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
      return;
    }

    if (event.key === "Enter") {
      if (activeIndex >= 0 && results[activeIndex]) {
        goToSymbol(results[activeIndex].symbol);
      } else {
        goToBestMatch(event.currentTarget);
      }
    }
  }

  return (
    <div ref={containerRef} className="relative w-full sm:max-w-xs">
      <Search
        size={16}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
      />
      <input
        id={STOCK_SEARCH_INPUT_ID}
        type="search"
        placeholder="Search..."
        aria-label="Search"
        value={query}
        onChange={(event) => {
          const value = event.target.value;
          setQuery(value);
          setIsOpen(true);
          setActiveIndex(-1);
          if (value.trim().length === 0) setResultSet(NO_RESULTS);
        }}
        onFocus={() => setIsOpen(true)}
        onKeyDown={handleKeyDown}
        className="w-full rounded-lg border border-card-border bg-card py-2.5 pl-10 pr-4 text-sm text-primary placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
      />

      {isOpen && results.length > 0 && (
        <div className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-lg border border-card-border bg-card shadow-md">
          {results.map((result, i) => (
            <button
              key={result.symbol}
              type="button"
              onClick={() => goToSymbol(result.symbol)}
              onMouseEnter={() => setActiveIndex(i)}
              className={`flex w-full cursor-pointer items-center justify-between px-3 py-2.5 text-left text-sm transition-colors ${
                i === activeIndex ? "bg-background" : ""
              }`}
            >
              <span className="font-medium text-primary">{result.symbol}</span>
              <span className="ml-3 truncate text-secondary">{result.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
