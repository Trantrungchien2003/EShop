"use client";

import { useId, useState } from "react";
import { CheckIcon, ShoppingCartIcon } from "lucide-react";
import Link from "next/link";

import { QuantityStepper } from "@/components/quantity-stepper";
import { Button } from "@/components/ui/button";
import { addToCart, MIN_CART_QUANTITY } from "@/lib/cart/cart-storage";
import type { Locale } from "@/lib/i18n/locales";

export type AddToCartLabels = {
  quantity: string;
  decreaseQuantity: string;
  increaseQuantity: string;
  addToCart: string;
  addedToCart: string;
  viewCart: string;
  cartStorageError: string;
  cartFullError: string;
};

type AddToCartControlsProps = {
  productId: number;
  locale: Locale;
  labels: AddToCartLabels;
};

type CartFeedback = {
  kind: "added" | "error";
  message: string;
};

export function AddToCartControls({
  productId,
  locale,
  labels,
}: AddToCartControlsProps) {
  const inputId = useId();
  const [quantity, setQuantity] = useState(MIN_CART_QUANTITY);
  const [feedback, setFeedback] = useState<CartFeedback | null>(null);

  function handleAddToCart() {
    const result = addToCart(productId, quantity);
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
          <QuantityStepper
            id={inputId}
            value={quantity}
            onChange={setQuantity}
            decreaseLabel={labels.decreaseQuantity}
            increaseLabel={labels.increaseQuantity}
          />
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
        {feedback &&
          (feedback.kind === "error" ? (
            <p className="text-sm font-medium text-destructive">
              {feedback.message}
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-emerald-700 dark:text-emerald-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckIcon className="size-4 shrink-0" aria-hidden="true" />
                <span>{feedback.message}</span>
              </span>
              <Link
                href={`/${locale}/cart`}
                className="inline-flex min-h-10 items-center font-semibold text-primary-text underline underline-offset-4 hover:text-primary-hover-text focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
              >
                {labels.viewCart}
              </Link>
            </div>
          ))}
      </div>
    </div>
  );
}
