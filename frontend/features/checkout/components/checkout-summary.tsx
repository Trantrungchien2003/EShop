"use client";

import { PackageIcon } from "lucide-react";
import Image from "next/image";

import type { CartSummary } from "@/lib/cart/cart-summary";
import { formatPrice, type Currency } from "@/lib/format-price";
import { formatTemplate } from "@/lib/format-template";

import type { CheckoutLabels } from "../types";

type CheckoutSummaryProps = {
  summary: CartSummary;
  currency: Currency;
  labels: CheckoutLabels;
  className?: string;
};

export function CheckoutSummary({
  summary,
  currency,
  labels,
  className,
}: CheckoutSummaryProps) {
  const totalQuantity = summary.items.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  return (
    <aside aria-labelledby="checkout-summary-heading" className={className}>
      <div className="space-y-4 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="checkout-summary-heading"
            className="text-lg font-bold tracking-tight text-foreground"
          >
            {labels.summaryHeading}
          </h2>
          <span className="text-sm text-muted-foreground">
            {formatTemplate(
              totalQuantity === 1
                ? labels.itemCountSingular
                : labels.itemCountPlural,
              { count: totalQuantity },
            )}
          </span>
        </div>

        <ul className="divide-y divide-border">
          {summary.items.map((item) => {
            const hasSale =
              item.unitPrice !== null &&
              item.originalUnitPrice !== null &&
              item.unitPrice < item.originalUnitPrice;
            const originalLineTotal =
              hasSale && item.originalUnitPrice !== null
                ? item.originalUnitPrice * item.quantity
                : null;

            return (
              <li
                key={item.productId}
                className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="relative size-16 shrink-0 overflow-hidden rounded-lg border border-border bg-white">
                  {item.product?.imageUrl ? (
                    <Image
                      src={item.product.imageUrl}
                      alt=""
                      fill
                      sizes="64px"
                      className="object-contain p-1"
                    />
                  ) : (
                    <div
                      className="flex size-full items-center justify-center bg-muted/60 text-muted-foreground"
                      aria-hidden="true"
                    >
                      <PackageIcon className="size-5 opacity-40" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm leading-snug font-medium break-words text-foreground">
                    {item.product?.name ?? `#${item.productId}`}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatTemplate(labels.quantityShort, {
                      count: item.quantity,
                    })}
                  </p>
                </div>

                {item.lineTotal !== null && (
                  <div className="shrink-0 text-right">
                    <p
                      className={
                        hasSale
                          ? "text-sm font-bold price text-(--sale)"
                          : "text-sm font-semibold price text-foreground"
                      }
                    >
                      {formatPrice(item.lineTotal, currency)}
                    </p>
                    {originalLineTotal !== null && (
                      <p className="text-xs price text-muted-foreground line-through">
                        <span className="sr-only">{labels.originalPrice} </span>
                        {formatPrice(originalLineTotal, currency)}
                      </p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <dl className="space-y-2.5 border-t border-border pt-4 text-sm">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-muted-foreground">{labels.subtotal}</dt>
            <dd className="font-medium price text-foreground">
              {formatPrice(summary.subtotal, currency)}
            </dd>
          </div>

          {summary.savings > 0 && (
            <div className="flex items-baseline justify-between gap-4 text-(--sale)">
              <dt>{labels.savings}</dt>
              <dd className="font-medium price">
                -{formatPrice(summary.savings, currency)}
              </dd>
            </div>
          )}

          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <dt className="text-muted-foreground">{labels.shippingLabel}</dt>
            <dd className="text-right text-muted-foreground">
              {labels.shippingNote}
            </dd>
          </div>

          <div className="flex items-baseline justify-between gap-4 border-t border-border pt-3 text-base font-bold text-foreground">
            <dt>{labels.total}</dt>
            <dd className="price text-primary">
              {formatPrice(summary.total, currency)}
            </dd>
          </div>
        </dl>
      </div>
    </aside>
  );
}
