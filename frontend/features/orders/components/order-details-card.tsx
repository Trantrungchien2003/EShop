"use client";

import { Badge } from "@/components/ui/badge";
import { formatPrice, type Currency } from "@/lib/format-price";
import { formatTemplate } from "@/lib/format-template";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { OrderTracking } from "@/lib/orders/types";

type OrderDetailsCardProps = {
  order: OrderTracking;
  originalPriceLabel: string;
  labels: Dictionary["orderTracking"];
};

export function OrderDetailsCard({
  order,
  originalPriceLabel,
  labels,
}: OrderDetailsCardProps) {
  const currency: Currency = order.currency === "usd" ? "USD" : "VND";
  const totalQuantity = order.items.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
      <section
        aria-labelledby="order-items-heading"
        className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="order-items-heading"
            className="text-lg font-bold tracking-tight text-foreground"
          >
            {labels.itemsHeading}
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
          {order.items.map((item) => {
            const hasDiscount =
              item.unitPrice < item.originalUnitPrice ||
              (item.discountPercent !== null && item.discountPercent > 0);
            const hasCodeDiscount = item.codeDiscount > 0;

            return (
              <li
                key={`${item.productId}-${item.sku}`}
                className="flex flex-wrap items-start justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm leading-snug font-semibold break-words text-foreground sm:text-base">
                    {item.name}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground sm:text-sm">
                    <span className="break-all sm:break-words">
                      {labels.sku}:{" "}
                      <span className="font-mono text-foreground">
                        {item.sku}
                      </span>
                    </span>
                    <span>
                      {formatTemplate(labels.quantity, {
                        count: item.quantity,
                      })}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-baseline gap-2 text-xs sm:text-sm">
                    <span
                      className={
                        hasDiscount
                          ? "font-semibold price text-sale-text"
                          : "price text-muted-foreground"
                      }
                    >
                      {formatPrice(item.unitPrice, currency)}
                    </span>
                    {hasDiscount && (
                      <>
                        <span className="price text-muted-foreground line-through">
                          <span className="sr-only">{originalPriceLabel} </span>
                          {formatPrice(item.originalUnitPrice, currency)}
                        </span>
                        {item.discountPercent !== null &&
                          item.discountPercent > 0 && (
                            <Badge className="bg-(--sale) text-white">
                              -{item.discountPercent}%
                            </Badge>
                          )}
                      </>
                    )}
                  </div>
                  {hasCodeDiscount && (
                    <p className="text-xs font-medium price text-sale-text sm:text-sm">
                      {formatTemplate(labels.itemCodeDiscount, {
                        amount: formatPrice(item.codeDiscount, currency),
                      })}
                    </p>
                  )}
                </div>

                <p className="shrink-0 text-sm font-semibold price text-foreground sm:text-base">
                  {formatPrice(item.lineTotal, currency)}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <section
        aria-labelledby="order-totals-heading"
        className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-5"
      >
        <h2
          id="order-totals-heading"
          className="text-lg font-bold tracking-tight text-foreground"
        >
          {labels.totalsHeading}
        </h2>

        <dl className="space-y-2.5 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-muted-foreground">
              {labels.paymentMethodLabel}
            </dt>
            <dd className="font-medium text-foreground">
              {labels.paymentMethods[order.paymentMethod]}
            </dd>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-muted-foreground">
              {labels.paymentStatusLabel}
            </dt>
            <dd>
              <Badge
                variant={
                  order.paymentStatus === "paid" ? "default" : "secondary"
                }
              >
                {labels.paymentStatuses[order.paymentStatus]}
              </Badge>
            </dd>
          </div>

          <div className="border-t border-border pt-3" />

          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-muted-foreground">{labels.itemsTotal}</dt>
            <dd className="font-medium price text-foreground">
              {formatPrice(order.itemsTotal, currency)}
            </dd>
          </div>

          {order.discountCode && (
            <div className="flex items-baseline justify-between gap-4 text-sale-text">
              <dt className="min-w-0 break-words">
                {formatTemplate(labels.discountCodeLine, {
                  code: order.discountCode,
                })}
              </dt>
              <dd className="shrink-0 font-medium price">
                −{formatPrice(order.discountAmount, currency)}
              </dd>
            </div>
          )}

          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <dt className="text-muted-foreground">{labels.shippingFee}</dt>
            <dd className="font-medium price text-foreground">
              {order.shippingFee === null
                ? labels.shippingFeePending
                : formatPrice(order.shippingFee, currency)}
            </dd>
          </div>

          <div className="flex items-baseline justify-between gap-4 border-t border-border pt-3 text-base font-bold text-foreground">
            <dt>{labels.total}</dt>
            <dd className="price">{formatPrice(order.total, currency)}</dd>
          </div>

          <div className="flex items-baseline justify-between gap-4 rounded-lg bg-muted/50 px-3 py-2.5 text-base font-bold text-foreground">
            <dt>{labels.amountDue}</dt>
            <dd className="price text-primary-text">
              {formatPrice(order.amountDue, currency)}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
