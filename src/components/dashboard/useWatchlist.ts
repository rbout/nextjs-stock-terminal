import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import type { WatchlistItem } from "@/components/dashboard/Watchlist";

const UNDO_MS = 6_000;

type Removal = {
  item: WatchlistItem;
  index: number;
  // Null if the removal failed.
  result: Promise<{ createdAt: string | null } | null>;
};

export type WatchlistNotice =
  | { type: "removed"; symbol: string }
  | { type: "error"; message: string };

// Updates instantly, and rolls back on failure.
export function useWatchlist(initialItems: WatchlistItem[]) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [notice, setNotice] = useState<WatchlistNotice | null>(null);
  const lastRemoval = useRef<Removal | null>(null);

  useEffect(() => {
    if (notice?.type !== "removed") return;
    const timeout = setTimeout(() => setNotice(null), UNDO_MS);
    return () => clearTimeout(timeout);
  }, [notice]);

  function insert(item: WatchlistItem, index: number) {
    setItems((current) =>
      current.some(({ symbol }) => symbol === item.symbol)
        ? current
        : [...current.slice(0, index), item, ...current.slice(index)]
    );
  }

  function drop(symbol: string) {
    setItems((current) => current.filter((item) => item.symbol !== symbol));
  }

  function add(item: WatchlistItem) {
    insert(item, items.length);
    setNotice(null);
    router.refresh();
  }

  async function remove(symbol: string) {
    const index = items.findIndex((item) => item.symbol === symbol);
    if (index === -1) return;
    const item = items[index];

    const result = fetch(`/api/watchlist/${encodeURIComponent(symbol)}`, { method: "DELETE" })
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null);
    lastRemoval.current = { item, index, result };
    drop(symbol);
    setNotice({ type: "removed", symbol });

    if (await result) {
      // Keeps the back button from showing the old list.
      router.refresh();
    } else {
      insert(item, index);
      setNotice({ type: "error", message: `Couldn't remove ${symbol}. Please try again.` });
    }
  }

  async function undo() {
    const removal = lastRemoval.current;
    if (!removal) return;
    lastRemoval.current = null;
    const { item, index } = removal;

    insert(item, index);
    setNotice(null);

    // Wait for the removal; if it failed, there's nothing to undo.
    const removed = await removal.result;
    if (!removed) return;

    const isRestored = await fetch(`/api/watchlist/${encodeURIComponent(item.symbol)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ createdAt: removed.createdAt }),
    })
      .then((response) => response.ok)
      .catch(() => false);

    if (isRestored) {
      router.refresh();
    } else {
      drop(item.symbol);
      setNotice({ type: "error", message: `Couldn't add ${item.symbol} back. Please try again.` });
    }
  }

  return { items, notice, add, remove, undo };
}
