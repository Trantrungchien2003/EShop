"use client";

import { useEffect, useState } from "react";
import { cn } from "cn";
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  PackageSearchIcon,
  PhoneCallIcon,
} from "lucide-react";
import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";
import {
  getLastOrderInMemory,
  readLastOrderReference,
} from "@/lib/orders/last-order-storage";
import type { OrderTracking } from "@/lib/orders/types";
import { formatVietnamTimeForLocale } from "@/lib/vietnam-time";

import { lookupOrder } from "../lookup-order";
import type { OrderCompleteLabels } from "../types";
import { AccountOrderNotice } from "./account-order-notice";
import { BankTransferCard } from "./bank-transfer-card";
import { CopyButton } from "./copy-button";
import { OrderDetailsCard } from "./order-details-card";
import { OrderCompleteSkeleton } from "./order-skeleton";
import { VnPayPaymentCard } from "./vn-pay-payment-card";

type OrderCompleteViewProps = {
  locale: Locale;
  labels: OrderCompleteLabels;
};

type CompleteState =
  | { kind: "loading" }
  | { kind: "ready"; order: OrderTracking; phone: string | null }
  | { kind: "empty" }
  | { kind: "error"; status: "tooManyRequests" | "failed" };

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

export function OrderCompleteView({ locale, labels }: OrderCompleteViewProps) {
  const [state, setState] = useState<CompleteState>({ kind: "loading" });
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const storedReference = readLastOrderReference();
    const memoryEntry = getLastOrderInMemory();

    async function loadOrder() {
      await Promise.resolve();
      if (cancelled) return;

      if (storedReference) {
        const memoryMatch =
          memoryEntry && memoryEntry.reference.code === storedReference.code
            ? memoryEntry.order
            : null;

        try {
          const result = await lookupOrder({
            code: storedReference.code,
            phone: storedReference.phone,
            signal: controller.signal,
          });
          if (cancelled) return;

          if (result.status === "found") {
            setState({
              kind: "ready",
              order: result.order,
              phone: storedReference.phone,
            });
            return;
          }
          if (memoryMatch) {
            setState({
              kind: "ready",
              order: memoryMatch,
              phone: storedReference.phone,
            });
            return;
          }
          if (result.status === "notFound") {
            setState({ kind: "empty" });
            return;
          }
          setState({
            kind: "error",
            status:
              result.status === "tooManyRequests"
                ? "tooManyRequests"
                : "failed",
          });
        } catch (error) {
          if (cancelled || isAbortError(error)) return;
          if (memoryMatch) {
            setState({
              kind: "ready",
              order: memoryMatch,
              phone: storedReference.phone,
            });
            return;
          }
          setState({ kind: "error", status: "failed" });
        }
        return;
      }

      if (memoryEntry) {
        if (!cancelled) {
          setState({
            kind: "ready",
            order: memoryEntry.order,
            phone: memoryEntry.reference.phone,
          });
        }
        return;
      }

      if (!cancelled) {
        setState({ kind: "empty" });
      }
    }

    void loadOrder();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [retryCount]);

  function handleRetry() {
    setState({ kind: "loading" });
    setRetryCount((count) => count + 1);
  }

  return (
    <div className="space-y-6">
      <nav aria-label={labels.breadcrumbNav}>
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <li>
            <Link
              href={`/${locale}`}
              className="inline-flex min-h-10 items-center hover:text-foreground focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
            >
              {labels.home}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-medium text-foreground">
            {labels.breadcrumb}
          </li>
        </ol>
      </nav>

      {state.kind === "loading" && <OrderCompleteSkeleton />}

      {state.kind === "empty" && (
        <section className="mx-auto max-w-xl space-y-4 rounded-xl border border-border bg-card p-6 text-center sm:p-8">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <PackageSearchIcon className="size-6" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {labels.noLastOrderHeading}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {labels.noLastOrderDescription}
            </p>
          </div>
          <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
            <Link
              href={`/${locale}/order-tracking`}
              className={cn(
                buttonVariants({ size: "lg" }),
                "min-h-11 w-full px-6 text-base font-semibold sm:w-auto",
              )}
            >
              {labels.trackOrder}
            </Link>
            <Link
              href={`/${locale}`}
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "min-h-11 w-full px-6 sm:w-auto",
              )}
            >
              {labels.continueShopping}
            </Link>
          </div>
        </section>
      )}

      {state.kind === "error" && (
        <section
          role="alert"
          className="mx-auto max-w-xl space-y-4 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center"
        >
          <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertTriangleIcon className="size-5" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-destructive sm:text-base">
            {state.status === "tooManyRequests"
              ? labels.tracking.tooManyRequests
              : labels.loadError}
          </p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              type="button"
              onClick={handleRetry}
              className="min-h-11 w-full cursor-pointer px-6 sm:w-auto"
            >
              {labels.retry}
            </Button>
            <Link
              href={`/${locale}/order-tracking`}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-h-11 w-full px-6 sm:w-auto",
              )}
            >
              {labels.trackOrder}
            </Link>
          </div>
        </section>
      )}

      {state.kind === "ready" && (
        <div className="space-y-6">
          <section className="space-y-5 rounded-xl border border-emerald-200 bg-card p-6 sm:p-8 dark:border-emerald-900">
            <div className="flex items-start gap-3">
              <CheckCircle2Icon
                className="mt-0.5 size-7 shrink-0 text-emerald-600 dark:text-emerald-300"
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-1">
                <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {labels.thankYouHeading}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {formatTemplate(labels.tracking.placedAt, {
                    time: formatVietnamTimeForLocale(
                      state.order.createdAt,
                      locale,
                    ),
                  })}{" "}
                  ({labels.tracking.vietnamTimeSuffix})
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 p-4">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {labels.orderCodeLabel}
                </p>
                <p className="font-mono text-2xl font-bold tracking-tight break-all text-foreground sm:text-3xl">
                  {state.order.code}
                </p>
              </div>
              <CopyButton
                value={state.order.code}
                fieldLabel={labels.orderCodeLabel}
                copyText={labels.tracking.copy}
                copiedText={labels.tracking.copied}
                copyAriaTemplate={labels.tracking.copyLabel}
                copiedAnnouncementTemplate={labels.tracking.copiedAnnouncement}
              />
            </div>

            <div className="flex items-start gap-3 rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm text-foreground">
              <PhoneCallIcon
                className="mt-0.5 size-5 shrink-0 text-primary-text"
                aria-hidden="true"
              />
              <p className="font-medium">{labels.callNotice}</p>
            </div>
          </section>

          <BankTransferCard order={state.order} labels={labels.tracking} />

          <VnPayPaymentCard
            order={state.order}
            phone={state.phone}
            locale={locale}
            labels={labels.tracking}
            onReloadOrder={handleRetry}
          />

          <OrderDetailsCard
            order={state.order}
            originalPriceLabel={labels.originalPrice}
            labels={labels.tracking}
          />

          <section className="space-y-4 rounded-xl border border-border bg-muted/30 p-5">
            <AccountOrderNotice
              locale={locale}
              code={state.order.code}
              labels={labels.account}
            />
            <p className="text-sm leading-relaxed text-foreground">
              {labels.trackHint}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href={`/${locale}/order-tracking`}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "min-h-11 w-full px-6 text-base font-semibold sm:w-auto",
                )}
              >
                {labels.trackOrder}
              </Link>
              <Link
                href={`/${locale}`}
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "min-h-11 w-full px-6 sm:w-auto",
                )}
              >
                {labels.continueShopping}
              </Link>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
