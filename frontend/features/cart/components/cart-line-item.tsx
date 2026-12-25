"use client";

import { cn } from "cn";
import { AlertTriangleIcon, PackageIcon, Trash2Icon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { QuantityStepper } from "@/components/quantity-stepper";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatPrice, type Currency } from "@/lib/format-price";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";

import type { CartLabels, CartSummaryItem } from "../types";

type CartLineItemProps = {
  item: CartSummaryItem;
  displayQuantity: number;
  locale: Locale;
  currency: Currency;
  labels: CartLabels;
  isPriceStale: boolean;
  onQuantityChange: (productId: number, quantity: number) => void;
  onSetMaxQuantity: (productId: number, maxQuantity: number) => void;
  onRemove: (productId: number) => void;
  registerRemoveButton: (
    productId: number,
    element: HTMLButtonElement | null,
  ) => void;
};

export function CartLineItem({
  item,
  displayQuantity,
  locale,
  currency,
  labels,
  isPriceStale,
  onQuantityChange,
  onSetMaxQuantity,
  onRemove,
  registerRemoveButton,
}: CartLineItemProps) {
  const { product, status } = item;
  const isPriced =
    (status === "available" || status === "notEnoughStock") &&
    item.unitPrice !== null &&
    item.originalUnitPrice !== null;
  const hasSale =
    isPriced &&
    item.unitPrice !== null &&
    item.originalUnitPrice !== null &&
    item.unitPrice < item.originalUnitPrice;

  const removeAriaLabel = product
    ? formatTemplate(labels.removeItem, { name: product.name })
    : labels.removeUnavailableItem;
  const maxQuantity = item.maxQuantity;

  return (
    <li className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-start gap-3 sm:gap-4">
        <div className="stay-light relative size-20 shrink-0 overflow-hidden rounded-lg border border-border bg-image-well sm:size-24">
          {product?.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt=""
              fill
              sizes="(min-width: 640px) 96px, 80px"
              className="object-contain p-1.5"
            />
          ) : (
            <div
              className="flex size-full items-center justify-center bg-muted/60 text-muted-foreground"
              aria-hidden="true"
            >
              <PackageIcon className="size-7 opacity-40" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1 space-y-1">
              {product ? (
                <>
                  <h2 className="text-sm leading-snug font-semibold break-words text-foreground sm:text-base">
                    <Link
                      href={`/${locale}/products/${product.slug}`}
                      className="hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      {product.name}
                    </Link>
                  </h2>
                  <p className="text-xs break-all text-muted-foreground sm:text-sm sm:break-words">
                    {labels.sku}:{" "}
                    <span className="font-mono text-foreground">
                      {product.sku}
                    </span>
                  </p>
                </>
              ) : (
                <p className="text-sm font-semibold text-foreground sm:text-base">
                  {labels.unavailable}
                </p>
              )}
            </div>

            <button
              ref={(element) => registerRemoveButton(item.productId, element)}
              type="button"
              onClick={() => onRemove(item.productId)}
              aria-label={removeAriaLabel}
              className={cn(
                buttonVariants({ variant: "ghost" }),
                "size-10 shrink-0 cursor-pointer p-0 text-muted-foreground hover:text-destructive sm:size-9",
              )}
            >
              <Trash2Icon className="size-4" aria-hidden="true" />
            </button>
          </div>

          {isPriced &&
            item.unitPrice !== null &&
            item.originalUnitPrice !== null && (
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                {hasSale ? (
                  <>
                    <span className="text-sm font-bold price text-sale-text sm:text-base">
                      {formatPrice(item.unitPrice, currency)}
                    </span>
                    <span className="text-xs price text-muted-foreground line-through sm:text-sm">
                      <span className="sr-only">{labels.originalPrice} </span>
                      {formatPrice(item.originalUnitPrice, currency)}
                    </span>
                    {item.resellerLevel == null &&
                      item.tierMinQuantity === null &&
                      product?.sale && (
                        <Badge className="bg-(--sale) text-white">
                          -{product.sale.percent}%
                        </Badge>
                      )}
                  </>
                ) : (
                  <span className="text-sm font-bold price text-primary-text sm:text-base">
                    {formatPrice(item.unitPrice, currency)}
                  </span>
                )}
              </div>
            )}

          {item.resellerLevel != null && (
            <p className="text-xs text-muted-foreground">
              {labels.resellerNote}
            </p>
          )}
          {item.tierMinQuantity !== null && (
            <p className="text-xs text-muted-foreground">
              {formatTemplate(labels.tierNote, { n: item.tierMinQuantity })}
            </p>
          )}
          {status === "notEnoughStock" && maxQuantity !== null && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <AlertTriangleIcon
                  className="size-4 shrink-0 text-amber-700 dark:text-amber-300"
                  aria-hidden="true"
                />
                <span>
                  {formatTemplate(
                    maxQuantity === 1
                      ? labels.notEnoughStockSingular
                      : labels.notEnoughStockPlural,
                    { count: maxQuantity },
                  )}
                </span>
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onSetMaxQuantity(item.productId, maxQuantity)}
                className="min-h-10 cursor-pointer bg-background px-3 text-xs font-semibold sm:min-h-8"
              >
                {formatTemplate(labels.changeQuantityTo, {
                  count: maxQuantity,
                })}
              </Button>
            </div>
          )}

          {status === "outOfStock" && (
            <p className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive">
              <AlertTriangleIcon
                className="size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{labels.outOfStock}</span>
            </p>
          )}

          {status === "quoteOnly" && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-foreground">
              <span>{labels.quoteOnly}</span>
              <Link
                href={`/${locale}/quote-request?product=${item.productId}`}
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "min-h-10 px-3 sm:min-h-8",
                )}
              >
                {labels.requestQuote}
              </Link>
            </div>
          )}

          {isPriced && product && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <QuantityStepper
                value={displayQuantity}
                onChange={(next) => onQuantityChange(item.productId, next)}
                inputAriaLabel={formatTemplate(labels.quantityLabel, {
                  name: product.name,
                })}
                decreaseLabel={formatTemplate(labels.decreaseQuantity, {
                  name: product.name,
                })}
                increaseLabel={formatTemplate(labels.increaseQuantity, {
                  name: product.name,
                })}
              />

              {item.lineTotal !== null && (
                <p
                  className={cn(
                    "text-base font-bold price text-foreground transition-opacity motion-reduce:transition-none",
                    isPriceStale && "opacity-60",
                  )}
                >
                  {formatPrice(item.lineTotal, currency)}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
