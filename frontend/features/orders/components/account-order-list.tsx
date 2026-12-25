"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AlertTriangleIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { getOrders } from "@/lib/account/account-api";
import { getAccountOrderHref } from "@/lib/account/account-paths";
import type { CustomerOrderSummary } from "@/lib/account/types";
import { formatPrice, fromApiCurrency } from "@/lib/format-price";
import { formatTemplate } from "@/lib/format-template";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { cn } from "@/lib/utils";
import { formatVietnamTimeForLocale } from "@/lib/vietnam-time";

export type AccountOrderListLabels = {
  heading: string;
  empty: string;
  guestHint: string;
  trackingLink: string;
  loadError: string;
  retry: string;
  placedAt: string;
  moreProducts: string;
  quantity: string;
  viewOrder: string;
  statuses: Dictionary["orderTracking"]["statuses"];
  paymentStatuses: Dictionary["orderTracking"]["paymentStatuses"];
};

type AccountOrderListProps = {
  locale: Locale;
  labels: AccountOrderListLabels;
};

type LoadState =
  | { kind: "loading" }
  | { kind: "unauthorized" }
  | { kind: "error"; seq: number }
  | { kind: "ready"; orders: CustomerOrderSummary[] };

export function AccountOrderList({ locale, labels }: AccountOrderListProps) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [retryCount, setRetryCount] = useState(0);

  const headingId = useId();
  const errorAlertRef = useRef<HTMLDivElement>(null);
  const seqRef = useRef(0);

  useEffect(() => {
    let cancelled = false;

    async function loadOrders() {
      const result = await getOrders();
      if (cancelled) return;

      if (result.status === "ok") {
        setState({ kind: "ready", orders: result.data });
        return;
      }

      if (result.status === "unauthorized") {
        setState({ kind: "unauthorized" });
        return;
      }

      seqRef.current += 1;
      setState({ kind: "error", seq: seqRef.current });
    }

    void loadOrders();

    return () => {
      cancelled = true;
    };
  }, [retryCount]);

  useEffect(() => {
    if (state.kind === "error") {
      errorAlertRef.current?.focus();
    }
  }, [state]);

  function handleRetry() {
    setState({ kind: "loading" });
    setRetryCount((count) => count + 1);
  }

  if (state.kind === "unauthorized") {
    return null;
  }

  const [guestBefore, guestAfter = ""] = labels.guestHint.split("{tracking}");

  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <h2
        id={headingId}
        className="text-xl font-bold tracking-tight text-foreground"
      >
        {labels.heading}
      </h2>

      {state.kind === "loading" && (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="space-y-3 rounded-xl border border-border bg-card p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="h-5 w-36 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                <div className="h-5 w-24 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              </div>
              <div className="h-4 w-44 animate-pulse rounded bg-muted motion-reduce:animate-none" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-muted motion-reduce:animate-none" />
            </div>
          ))}
        </div>
      )}

      {state.kind === "error" && (
        <div
          ref={errorAlertRef}
          tabIndex={-1}
          role="alert"
          className="space-y-4 rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-sm font-medium text-destructive focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="flex items-start gap-3">
            <AlertTriangleIcon
              className="mt-0.5 size-5 shrink-0"
              aria-hidden="true"
            />
            <p>{labels.loadError}</p>
          </div>
          <div>
            <Button
              type="button"
              variant="outline"
              onClick={handleRetry}
              className="min-h-11 w-full cursor-pointer bg-background px-5 text-foreground sm:min-h-10 sm:w-auto"
            >
              {labels.retry}
            </Button>
          </div>
        </div>
      )}

      {state.kind === "ready" && state.orders.length === 0 && (
        <div className="rounded-xl border border-border bg-card p-5 text-sm leading-relaxed text-muted-foreground">
          {labels.empty}
        </div>
      )}

      {state.kind === "ready" && state.orders.length > 0 && (
        <ul className="space-y-3">
          {state.orders.map((order) => {
            const productSummary =
              order.productNames.length > 1
                ? formatTemplate(labels.moreProducts, {
                    first: order.productNames[0],
                    count: order.productNames.length - 1,
                  })
                : (order.productNames[0] ?? "");

            return (
              <li key={order.code}>
                <Link
                  href={getAccountOrderHref(locale, order.code)}
                  className="block space-y-2.5 rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-base font-semibold text-foreground">
                      {order.code}
                    </span>
                    <span
                      className={cn(
                        "rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold",
                        order.status === "cancelled"
                          ? "text-muted-foreground"
                          : "text-foreground",
                      )}
                    >
                      {labels.statuses[order.status]}
                    </span>
                  </div>

                  <p className="text-sm text-muted-foreground">
                    {formatTemplate(labels.placedAt, {
                      time: formatVietnamTimeForLocale(order.createdAt, locale),
                    })}
                  </p>

                  {productSummary && (
                    <p className="text-sm font-medium break-words text-foreground">
                      {productSummary}
                    </p>
                  )}

                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-border/60 pt-2.5 text-sm">
                    <span className="text-muted-foreground">
                      {formatTemplate(labels.quantity, {
                        count: order.quantity,
                      })}{" "}
                      · {labels.paymentStatuses[order.paymentStatus]}
                    </span>
                    <div className="flex items-baseline gap-3">
                      <span className="text-base font-bold price text-foreground">
                        {formatPrice(
                          order.total,
                          fromApiCurrency(order.currency),
                        )}
                      </span>
                      <span className="font-medium text-primary-text">
                        {labels.viewOrder}
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-sm leading-relaxed text-muted-foreground">
        {guestBefore}
        <Link
          href={`/${locale}/order-tracking`}
          className="font-medium text-primary-text underline underline-offset-4 hover:text-primary-hover-text focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {labels.trackingLink}
        </Link>
        {guestAfter}
      </p>
    </section>
  );
}
