"use client";

import { useId } from "react";
import { cn } from "cn";
import { PackageIcon, TagIcon, XIcon } from "lucide-react";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CartSummary } from "@/lib/cart/cart-summary";
import { MAX_DISCOUNT_CODE_LENGTH } from "@/lib/cart/discount-code-storage";
import { formatPrice, type Currency } from "@/lib/format-price";
import { formatTemplate } from "@/lib/format-template";

import type { CheckoutLabels } from "../types";

type CheckoutSummaryProps = {
  summary: CartSummary;
  currency: Currency;
  labels: CheckoutLabels;
  discountCodeInput: string;
  discountCodeError: string | null;
  isApplyingDiscountCode: boolean;
  disabled?: boolean;
  onDiscountCodeInputChange: (value: string) => void;
  onApplyDiscountCode: () => void;
  onRemoveDiscountCode: () => void;
  className?: string;
};

export function CheckoutSummary({
  summary,
  currency,
  labels,
  discountCodeInput,
  discountCodeError,
  isApplyingDiscountCode,
  disabled = false,
  onDiscountCodeInputChange,
  onApplyDiscountCode,
  onRemoveDiscountCode,
  className,
}: CheckoutSummaryProps) {
  const discountInputId = useId();
  const discountErrorId = useId();

  const totalQuantity = summary.items.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );
  const appliedCode = summary.discountCode;
  const hasCodeDiscountTotal = appliedCode !== null && appliedCode.amount > 0;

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
            const hasCodeDiscount =
              item.codeDiscount !== null && item.codeDiscount > 0;
            const hasReduction = hasSale || hasCodeDiscount;
            const originalLineTotal =
              hasReduction && item.originalUnitPrice !== null
                ? item.originalUnitPrice * item.quantity
                : null;

            return (
              <li
                key={item.productId}
                className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="stay-light relative size-16 shrink-0 overflow-hidden rounded-lg border border-border bg-image-well">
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
                  {item.resellerLevel != null && (
                    <p className="text-xs text-muted-foreground">
                      {labels.resellerNote}
                    </p>
                  )}
                  {item.tierMinQuantity !== null && (
                    <p className="text-xs text-muted-foreground">
                      {formatTemplate(labels.tierNote, {
                        n: item.tierMinQuantity,
                      })}
                    </p>
                  )}
                  {hasCodeDiscount && item.codeDiscount !== null && (
                    <p className="text-xs font-medium price text-sale-text">
                      {formatTemplate(labels.itemCodeDiscount, {
                        amount: formatPrice(item.codeDiscount, currency),
                      })}
                    </p>
                  )}
                </div>

                {item.lineTotal !== null && (
                  <div className="shrink-0 text-right">
                    <p
                      className={
                        hasReduction
                          ? "text-sm font-bold price text-sale-text"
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

        <div className="space-y-2 border-t border-border pt-4">
          <Label
            htmlFor={discountInputId}
            className="text-sm font-semibold text-foreground"
          >
            {labels.discountCodeLabel}
          </Label>

          {appliedCode ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2">
              <span
                className="inline-flex min-w-0 items-center gap-1.5 text-sm font-semibold text-primary-text"
                aria-label={formatTemplate(labels.discountCodeAppliedLabel, {
                  code: appliedCode.code,
                })}
              >
                <TagIcon className="size-4 shrink-0" aria-hidden="true" />
                <span className="font-mono break-all">{appliedCode.code}</span>
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled || isApplyingDiscountCode}
                aria-label={formatTemplate(labels.discountCodeRemoveAria, {
                  code: appliedCode.code,
                })}
                onClick={onRemoveDiscountCode}
                className="min-h-11 shrink-0 cursor-pointer gap-1 px-2.5 text-xs font-semibold text-muted-foreground hover:text-destructive sm:min-h-8"
              >
                <XIcon className="size-3.5" aria-hidden="true" />
                <span>{labels.discountCodeRemove}</span>
              </Button>
            </div>
          ) : (
            <div className="flex items-start gap-2">
              <Input
                id={discountInputId}
                type="text"
                name="discountCode"
                maxLength={MAX_DISCOUNT_CODE_LENGTH}
                autoComplete="off"
                spellCheck={false}
                disabled={disabled || isApplyingDiscountCode}
                placeholder={labels.discountCodePlaceholder}
                value={discountCodeInput}
                aria-invalid={discountCodeError ? true : undefined}
                aria-describedby={
                  discountCodeError ? discountErrorId : undefined
                }
                onChange={(event) =>
                  onDiscountCodeInputChange(event.target.value.toUpperCase())
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    onApplyDiscountCode();
                  }
                }}
                className="h-11 min-w-0 flex-1 font-mono text-base uppercase sm:h-10 md:text-sm"
              />
              <Button
                type="button"
                variant="outline"
                disabled={disabled || isApplyingDiscountCode}
                onClick={onApplyDiscountCode}
                className="min-h-11 shrink-0 cursor-pointer px-4 font-semibold sm:min-h-10"
              >
                {isApplyingDiscountCode
                  ? labels.discountCodeApplying
                  : labels.discountCodeApply}
              </Button>
            </div>
          )}

          {discountCodeError && (
            <p
              id={discountErrorId}
              role="alert"
              className="text-sm text-destructive"
            >
              {discountCodeError}
            </p>
          )}
        </div>

        <dl
          aria-busy={isApplyingDiscountCode}
          className={cn(
            "space-y-2.5 border-t border-border pt-4 text-sm transition-opacity motion-reduce:transition-none",
            isApplyingDiscountCode && "opacity-60",
          )}
        >
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-muted-foreground">{labels.subtotal}</dt>
            <dd className="font-medium price text-foreground">
              {formatPrice(summary.subtotal, currency)}
            </dd>
          </div>

          {hasCodeDiscountTotal && (
            <div className="flex items-baseline justify-between gap-4 text-sale-text">
              <dt className="min-w-0 break-words">
                {formatTemplate(labels.discountCodeLine, {
                  code: appliedCode.code,
                })}
              </dt>
              <dd className="shrink-0 font-medium price">
                −{formatPrice(appliedCode.amount, currency)}
              </dd>
            </div>
          )}

          {summary.savings > 0 && !hasCodeDiscountTotal && (
            <div className="flex items-baseline justify-between gap-4 text-sale-text">
              <dt>{labels.savings}</dt>
              <dd className="font-medium price">
                −{formatPrice(summary.savings, currency)}
              </dd>
            </div>
          )}

          {hasCodeDiscountTotal && summary.savings > appliedCode.amount && (
            <div className="flex items-baseline justify-between gap-4 text-sale-text">
              <dt>{labels.totalSavings}</dt>
              <dd className="font-medium price">
                {formatPrice(summary.savings, currency)}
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
            <dd className="price text-primary-text">
              {formatPrice(summary.total, currency)}
            </dd>
          </div>
        </dl>
      </div>
    </aside>
  );
}
