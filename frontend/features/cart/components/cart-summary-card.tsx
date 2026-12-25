"use client";

import { cn } from "cn";
import { AlertTriangleIcon } from "lucide-react";
import Link from "next/link";

import { QuotePdfDownload } from "@/components/quote-pdf-download";
import { Button, buttonVariants } from "@/components/ui/button";
import { getSignInHref } from "@/lib/account/account-paths";
import { useCustomerSession } from "@/lib/account/use-customer-session";
import { formatPrice, type Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

import type { CartLabels, CartSummary } from "../types";

type CartSummaryCardProps = {
  summary: CartSummary;
  locale: Locale;
  currency: Currency;
  labels: CartLabels;
  isLoading: boolean;
  hasError: boolean;
  hasBlockingItems: boolean;
};

export function CartSummaryCard({
  summary,
  locale,
  currency,
  labels,
  isLoading,
  hasError,
  hasBlockingItems,
}: CartSummaryCardProps) {
  const session = useCustomerSession();
  const isGuest = session.status === "guest";
  const canProceedToCheckout = !isLoading && !hasError && summary.canCheckOut;
  const checkoutHref = isGuest
    ? getSignInHref(locale, "sign-in", `/${locale}/checkout`)
    : `/${locale}/checkout`;
  const checkoutLabel = isGuest ? labels.signInToCheckOut : labels.checkOut;

  return (
    <aside
      aria-labelledby="cart-summary-heading"
      className="space-y-4 rounded-xl border border-border bg-card p-5 lg:sticky lg:top-[calc(var(--shop-sticky-h)+1.5rem)]"
    >
      <h2
        id="cart-summary-heading"
        className="text-lg font-bold tracking-tight text-foreground"
      >
        {labels.summaryHeading}
      </h2>

      {hasBlockingItems && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
        >
          <AlertTriangleIcon
            className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-300"
            aria-hidden="true"
          />
          <p>{labels.blockingNotice}</p>
        </div>
      )}

      <dl
        aria-busy={isLoading}
        className={cn(
          "space-y-2.5 text-sm transition-opacity motion-reduce:transition-none",
          isLoading && "opacity-60",
        )}
      >
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-muted-foreground">{labels.subtotal}</dt>
          <dd className="font-medium price text-foreground">
            {formatPrice(summary.subtotal, currency)}
          </dd>
        </div>

        {summary.savings > 0 && (
          <div className="flex items-baseline justify-between gap-4 text-sale-text">
            <dt>{labels.savings}</dt>
            <dd className="font-medium price">
              -{formatPrice(summary.savings, currency)}
            </dd>
          </div>
        )}

        <div className="flex items-baseline justify-between gap-4 border-t border-border pt-3 text-base font-bold text-foreground">
          <dt>{labels.total}</dt>
          <dd className="price text-primary-text">
            {formatPrice(summary.total, currency)}
          </dd>
        </div>
      </dl>

      <p className="text-xs leading-relaxed text-muted-foreground">
        {labels.shippingNote}
      </p>

      <div className="space-y-2 pt-1">
        {canProceedToCheckout ? (
          <Link
            href={checkoutHref}
            className={cn(
              buttonVariants({ size: "lg" }),
              "min-h-11 w-full text-base font-semibold",
            )}
          >
            {checkoutLabel}
          </Link>
        ) : (
          <Button
            type="button"
            size="lg"
            disabled
            className="min-h-11 w-full text-base font-semibold"
          >
            {checkoutLabel}
          </Button>
        )}

        <Link
          href={`/${locale}`}
          className="inline-flex min-h-10 w-full items-center justify-center rounded-lg text-sm font-medium text-primary-text underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-9"
        >
          {labels.continueShopping}
        </Link>
      </div>

      <div className="mt-4 border-t border-border pt-4">
        <QuotePdfDownload
          language={locale}
          currency={currency}
          items={summary.items.map(({ productId, quantity }) => ({
            productId,
            quantity,
          }))}
          labels={labels.quotePdf}
          disabled={isLoading || hasError}
        />
      </div>
    </aside>
  );
}
