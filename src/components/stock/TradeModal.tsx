"use client";

import { Minus, Plus, X } from "lucide-react";
import { useState } from "react";

import Modal from "@/components/ui/Modal";
import { formatCurrency, formatPercent, signColor } from "@/lib/format";

type TradeSide = "BUY" | "SELL";

type TradeModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialSide: TradeSide;
  symbol: string;
  companyName: string;
  logoUrl: string | null;
  price: number;
  changePercent: number;
  buyingPower: number;
  sharesOwned: number;
};

export default function TradeModal({
  isOpen,
  onClose,
  onSuccess,
  initialSide,
  symbol,
  companyName,
  logoUrl,
  price,
  changePercent,
  buyingPower,
  sharesOwned,
}: TradeModalProps) {
  const [side, setSide] = useState<TradeSide>(initialSide);
  const [quantity, setQuantity] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modal stays mounted (close animation), so resync state on reopen here, during render, not in an effect.
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setSide(initialSide);
      setQuantity(1);
      setError(null);
    }
  }

  const estimatedTotal = quantity * price;
  const isBuy = side === "BUY";
  const exceedsLimit = isBuy ? estimatedTotal > buyingPower : quantity > sharesOwned;

  function handleClose() {
    setQuantity(1);
    setError(null);
    onClose();
  }

  function switchSide(next: TradeSide) {
    setSide(next);
    setError(null);
  }

  function stepQuantity(delta: number) {
    setError(null);
    setQuantity((q) => Math.max(1, q + delta));
  }

  function setQuantityFromInput(value: number) {
    setError(null);
    setQuantity(Math.max(1, Math.round(value) || 1));
  }

  async function handleSubmit() {
    if (quantity <= 0 || exceedsLimit) return;
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/trade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: side, symbol, quantity }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      onSuccess();
      handleClose();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} className="max-w-xl">
      <div className="flex items-start justify-between">
        <h2 className="font-serif text-2xl font-semibold text-primary">
          {isBuy ? "Buy" : "Sell"} {symbol}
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

      <div className="mt-4 flex items-center gap-3 rounded-lg border border-card-border p-3">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- external, arbitrary-domain logo URLs; not worth allowlisting every possible host
          <img
            src={logoUrl}
            alt=""
            className="h-10 w-10 rounded-full border border-card-border object-contain"
          />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/15 text-sm font-semibold text-accent">
            {symbol.slice(0, 1)}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-primary">{companyName}</p>
          <p className="text-xs text-secondary">{symbol}</p>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold text-primary">{formatCurrency(price)}</p>
          <p className={`text-xs font-medium ${signColor(changePercent)}`}>
            {formatPercent(changePercent)} today
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => switchSide("BUY")}
          className={`cursor-pointer rounded-lg py-2.5 text-sm font-semibold transition-colors ${
            isBuy ? "bg-positive text-background" : "border border-card-border bg-card text-primary hover:bg-background"
          }`}
        >
          Buy
        </button>
        <button
          type="button"
          onClick={() => switchSide("SELL")}
          disabled={sharesOwned === 0}
          className={`cursor-pointer rounded-lg py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
            !isBuy ? "bg-negative text-background" : "border border-card-border bg-card text-primary hover:bg-background"
          }`}
        >
          Sell
        </button>
      </div>

      <p className="mt-6 text-sm font-medium text-primary">Shares</p>
      <div className="mt-2 flex items-center gap-3">
        <button
          type="button"
          onClick={() => stepQuantity(-1)}
          disabled={quantity <= 1}
          aria-label="Decrease shares"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-card-border bg-card text-primary transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Minus size={16} />
        </button>
        <input
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          value={quantity}
          onChange={(event) => setQuantityFromInput(Number(event.target.value))}
          className="w-full rounded-lg border border-card-border bg-card px-4 py-2.5 text-center text-sm text-primary focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
        />
        <button
          type="button"
          onClick={() => stepQuantity(1)}
          aria-label="Increase shares"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-card-border bg-card text-primary transition-colors hover:bg-background"
        >
          <Plus size={16} />
        </button>
      </div>

      <div className="mt-6 space-y-2 rounded-lg bg-background p-4 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-secondary">Market price</span>
          <span className="text-primary">{formatCurrency(price)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-secondary">
            Estimated {isBuy ? "cost" : "proceeds"}
          </span>
          <span className="font-medium text-primary">{formatCurrency(estimatedTotal)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-secondary">
            {isBuy ? "Buying power" : "Shares owned"}
          </span>
          <span className={exceedsLimit ? "font-medium text-negative" : "text-primary"}>
            {isBuy ? formatCurrency(buyingPower) : sharesOwned}
          </span>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-negative">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={quantity <= 0 || exceedsLimit || isSubmitting}
        className={`mt-6 w-full cursor-pointer rounded-lg py-3 text-sm font-semibold text-background transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
          isBuy ? "bg-positive hover:opacity-90" : "bg-negative hover:opacity-90"
        }`}
      >
        {isSubmitting
          ? isBuy
            ? "Buying…"
            : "Selling…"
          : `${isBuy ? "Buy" : "Sell"} ${quantity} share${quantity === 1 ? "" : "s"} for ${formatCurrency(estimatedTotal)}`}
      </button>
    </Modal>
  );
}
