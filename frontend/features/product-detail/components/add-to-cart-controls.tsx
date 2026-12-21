"use client";

import { useId, useState, type ChangeEvent } from "react";
import { CheckIcon, MinusIcon, PlusIcon, ShoppingCartIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  addToCart,
  clampCartQuantity,
  MAX_CART_QUANTITY,
  MIN_CART_QUANTITY,
} from "@/lib/cart/cart-storage";

import { parseQuantityInput, stepQuantity } from "../product-detail-helpers";

export type AddToCartLabels = {
  quantity: string;
  decreaseQuantity: string;
  increaseQuantity: string;
  addToCart: string;
  addedToCart: string;
  cartStorageError: string;
  cartFullError: string;
};

type AddToCartControlsProps = {
  productId: number;
  labels: AddToCartLabels;
};

type CartFeedback = {
  kind: "added" | "error";
  message: string;
};

export function AddToCartControls({
  productId,
  labels,
}: AddToCartControlsProps) {
  const inputId = useId();
  const [quantity, setQuantity] = useState(MIN_CART_QUANTITY);
  const [inputValue, setInputValue] = useState(String(MIN_CART_QUANTITY));
  const [feedback, setFeedback] = useState<CartFeedback | null>(null);

  function updateQuantity(next: number) {
    const clamped = clampCartQuantity(next);
    setQuantity(clamped);
    setInputValue(String(clamped));
  }

  function handleDecrease() {
    const base = parseQuantityInput(inputValue);
    updateQuantity(stepQuantity(base, -1));
  }

  function handleIncrease() {
    const base = parseQuantityInput(inputValue);
    updateQuantity(stepQuantity(base, 1));
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const raw = event.target.value;
    setInputValue(raw);
    const trimmed = raw.trim();
    if (/^\d+$/.test(trimmed)) {
      setQuantity(clampCartQuantity(Number(trimmed)));
    }
  }

  function handleInputBlur() {
    updateQuantity(parseQuantityInput(inputValue));
  }

  function handleAddToCart() {
    const corrected = parseQuantityInput(inputValue);
    updateQuantity(corrected);

    const result = addToCart(productId, corrected);
    if (result.ok) {
      setFeedback({ kind: "added", message: labels.addedToCart });
    } else if (result.error === "cartFull") {
      setFeedback({ kind: "error", message: labels.cartFullError });
    } else {
      setFeedback({ kind: "error", message: labels.cartStorageError });
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-foreground"
          >
            {labels.quantity}
          </label>
          <div className="inline-flex items-center">
            <button
              type="button"
              onClick={handleDecrease}
              disabled={quantity <= MIN_CART_QUANTITY}
              aria-label={labels.decreaseQuantity}
              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-l-lg border border-r-0 border-input bg-background text-foreground transition-colors hover:bg-muted focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none"
            >
              <MinusIcon className="size-4" aria-hidden="true" />
            </button>
            <input
              id={inputId}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={inputValue}
              onChange={handleInputChange}
              onBlur={handleInputBlur}
              className="h-10 w-14 border border-input bg-background text-center text-sm font-medium text-foreground focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            />
            <button
              type="button"
              onClick={handleIncrease}
              disabled={quantity >= MAX_CART_QUANTITY}
              aria-label={labels.increaseQuantity}
              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-r-lg border border-l-0 border-input bg-background text-foreground transition-colors hover:bg-muted focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none"
            >
              <PlusIcon className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <Button
          type="button"
          size="lg"
          onClick={handleAddToCart}
          className="min-h-11 w-full cursor-pointer px-6 text-base font-semibold sm:w-auto"
        >
          <ShoppingCartIcon className="size-4" aria-hidden="true" />
          <span>{labels.addToCart}</span>
        </Button>
      </div>

      <div aria-live="polite" aria-atomic="true" className="min-h-5">
        {feedback && (
          <p
            className={
              feedback.kind === "error"
                ? "text-sm font-medium text-destructive"
                : "inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700"
            }
          >
            {feedback.kind === "added" && (
              <CheckIcon className="size-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.message}</span>
          </p>
        )}
      </div>
    </div>
  );
}
