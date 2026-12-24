"use client";

import { X } from "lucide-react";
import { useState } from "react";

import Modal from "@/components/ui/Modal";
import { formatCurrency, formatWholeCurrency } from "@/lib/format";

const PRESET_AMOUNTS = [1000, 10000, 50000, 100000];

type DepositModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (cashBalance: number) => void;
};

export default function DepositModal({isOpen, onClose, onSuccess}: DepositModalProps) {
  const [selectedPreset, setSelectedPreset] = useState<number | null>(PRESET_AMOUNTS[0]);
  const [customAmount, setCustomAmount] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const amount = customAmount
    ? Math.round((Number(customAmount) || 0) * 100) / 100
    : selectedPreset ?? 0;
  const formattedAmount = Number.isInteger(amount)
    ? formatWholeCurrency(amount)
    : formatCurrency(amount);

  function selectPreset(preset: number) {
    setSelectedPreset(preset);
    setCustomAmount("");
  }

  function handleCustomAmountChange(value: string) {
    setCustomAmount(value);
    setSelectedPreset(null);
  }

  async function handleSubmit() {
    if (amount <= 0) return;
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/account/deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      onSuccess(Number(data.cashBalance));
      onClose();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-md">
      <div className="flex items-start justify-between">
        <h2 className="font-serif text-2xl font-semibold text-primary">
          Deposit funds
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="cursor-pointer text-secondary transition-colors hover:text-primary"
        >
          <X size={20} />
        </button>
      </div>

      <p className="mt-3 text-sm text-secondary">
        This is simulated money for testing the app. No real funds are
        involved.
      </p>

      <p className="mt-6 text-sm font-medium text-primary">Choose an amount</p>
      <div className="mt-2 grid grid-cols-2 gap-3">
        {PRESET_AMOUNTS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => selectPreset(preset)}
            className={`cursor-pointer rounded-lg py-3 text-sm font-semibold transition-colors ${
              selectedPreset === preset
                ? "bg-primary/80 text-background"
                : "border border-card-border bg-card text-primary hover:bg-background"
            }`}
          >
            {formatWholeCurrency(preset)}
          </button>
        ))}
      </div>

      <label htmlFor="custom-amount" className="mt-6 block text-sm font-medium text-primary">
        Or enter a custom amount
      </label>
      <input
        id="custom-amount"
        type="number"
        inputMode="decimal"
        min={0}
        step="0.01"
        placeholder="$0.00"
        value={customAmount}
        onChange={(event) => handleCustomAmountChange(event.target.value)}
        className="mt-2 w-full rounded-lg border border-card-border bg-card px-4 py-2.5 text-sm text-primary placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
      />

      {error && (
        <p role="alert" className="mt-4 text-sm text-negative">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={amount <= 0 || isSubmitting}
        className="mt-6 w-full cursor-pointer rounded-lg bg-accent py-3 text-sm font-semibold text-background transition-colors hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Depositing…" : `Deposit ${formattedAmount}`}
      </button>
    </Modal>
  );
}
