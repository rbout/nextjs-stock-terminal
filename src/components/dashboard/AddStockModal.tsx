"use client";

import { X } from "lucide-react";
import { useState } from "react";

import Modal from "@/components/ui/Modal";
import type { WatchlistItem } from "@/components/dashboard/Watchlist";
import { INVALID_SYMBOL_MESSAGE, SYMBOL_PATTERN } from "@/lib/symbol";

type AddStockModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onAdded: (item: WatchlistItem) => void;
};

export default function AddStockModal({isOpen, onClose, onAdded}: AddStockModalProps) {
  const [symbol, setSymbol] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleClose() {
    setSymbol("");
    setError(null);
    onClose();
  }

  function handleSymbolChange(value: string) {
    setSymbol(value.toUpperCase());
    setError(null);
  }

  async function handleSubmit() {
    const trimmed = symbol.trim();
    if (!SYMBOL_PATTERN.test(trimmed)) {
      setError(INVALID_SYMBOL_MESSAGE);
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/watchlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symbol: trimmed }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      onAdded(data.item);
      handleClose();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} className="max-w-md">
      <div className="flex items-start justify-between">
        <h2 className="font-serif text-2xl font-semibold text-primary">
          Add a stock
        </h2>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close"
          className="cursor-pointer text-secondary transition-colors hover:text-primary"
        >
          <X size={20} />
        </button>
      </div>

      <p className="mt-3 text-sm text-secondary">
        Track a stock&apos;s price on your watchlist before you buy it.
      </p>

      <label htmlFor="stock-symbol" className="mt-6 block text-sm font-medium text-primary">
        Symbol
      </label>
      <input
        id="stock-symbol"
        type="text"
        placeholder="e.g. AAPL"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        value={symbol}
        onChange={(event) => handleSymbolChange(event.target.value)}
        onKeyDown={(event) => event.key === "Enter" && handleSubmit()}
        className="mt-2 w-full rounded-lg border border-card-border bg-card px-4 py-2.5 text-sm text-primary placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
      />

      {error && (
        <p role="alert" className="mt-2 text-sm text-negative">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={symbol.trim().length === 0 || isSubmitting}
        className="mt-6 w-full cursor-pointer rounded-lg bg-accent py-3 text-sm font-semibold text-background transition-colors hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Adding…" : "Add to watchlist"}
      </button>
    </Modal>
  );
}
