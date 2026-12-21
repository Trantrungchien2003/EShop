"use client";

import { useState, type ChangeEvent, type KeyboardEvent } from "react";
import { MinusIcon, PlusIcon } from "lucide-react";

import {
  clampCartQuantity,
  MAX_CART_QUANTITY,
  MIN_CART_QUANTITY,
  parseQuantityInput,
  stepQuantity,
} from "@/lib/cart/cart-storage";

type QuantityStepperProps = {
  id?: string;
  value: number;
  onChange: (next: number) => void;
  decreaseLabel: string;
  increaseLabel: string;
  inputAriaLabel?: string;
  disabled?: boolean;
};

/**
 * Shared 1..99 quantity control used on the product page and in the cart.
 * Allows free typing and normalizes out-of-range or blank input on blur.
 */
export function QuantityStepper({
  id,
  value,
  onChange,
  decreaseLabel,
  increaseLabel,
  inputAriaLabel,
  disabled = false,
}: QuantityStepperProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const inputValue = draft ?? String(value);

  function commitValue(next: number) {
    const clamped = clampCartQuantity(next);
    setDraft(null);
    if (clamped !== value) {
      onChange(clamped);
    }
  }

  function handleDecrease() {
    const base = draft !== null ? parseQuantityInput(draft) : value;
    commitValue(stepQuantity(base, -1));
  }

  function handleIncrease() {
    const base = draft !== null ? parseQuantityInput(draft) : value;
    commitValue(stepQuantity(base, 1));
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const raw = event.target.value;
    setDraft(raw);
    const trimmed = raw.trim();
    if (/^\d+$/.test(trimmed)) {
      const clamped = clampCartQuantity(Number(trimmed));
      if (clamped !== value) {
        onChange(clamped);
      }
    }
  }

  function handleInputBlur() {
    commitValue(parseQuantityInput(inputValue));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      commitValue(parseQuantityInput(inputValue));
    }
  }

  return (
    <div className="inline-flex items-center">
      <button
        type="button"
        onClick={handleDecrease}
        disabled={disabled || value <= MIN_CART_QUANTITY}
        aria-label={decreaseLabel}
        className="inline-flex size-10 cursor-pointer items-center justify-center rounded-l-lg border border-r-0 border-input bg-background text-foreground transition-colors hover:bg-muted focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none"
      >
        <MinusIcon className="size-4" aria-hidden="true" />
      </button>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        aria-label={inputAriaLabel}
        value={inputValue}
        disabled={disabled}
        onChange={handleInputChange}
        onBlur={handleInputBlur}
        onKeyDown={handleKeyDown}
        className="h-10 w-12 border border-input bg-background text-center text-sm font-medium text-foreground focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 sm:w-14"
      />
      <button
        type="button"
        onClick={handleIncrease}
        disabled={disabled || value >= MAX_CART_QUANTITY}
        aria-label={increaseLabel}
        className="inline-flex size-10 cursor-pointer items-center justify-center rounded-r-lg border border-l-0 border-input bg-background text-foreground transition-colors hover:bg-muted focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none"
      >
        <PlusIcon className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
