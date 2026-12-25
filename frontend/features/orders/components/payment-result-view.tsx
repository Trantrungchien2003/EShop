"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "cn";
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  ClockIcon,
  RefreshCwIcon,
  XCircleIcon,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { Button, buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/locales";
import {
  MAX_VNPAY_RETURN_QUERY_LENGTH,
  normalizeVnPayReturnQuery,
  submitVnPayReturn,
  type VnPayReturnResult,
} from "@/lib/payments/vnpay-api";

import type { PaymentResultLabels } from "../types";

type PaymentResultViewProps = {
  locale: Locale;
  labels: PaymentResultLabels;
};

type FetchRecord = {
  key: string;
  result: VnPayReturnResult;
};

const INVALID_RESULT: VnPayReturnResult = {
  status: "ok",
  outcome: "invalid",
  orderCode: null,
};

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

export function PaymentResultView({ locale, labels }: PaymentResultViewProps) {
  const searchParams = useSearchParams();
  const query = normalizeVnPayReturnQuery(searchParams.toString());
  const hasValidQuery =
    query.length > 0 && query.length <= MAX_VNPAY_RETURN_QUERY_LENGTH;

  const [attempt, setAttempt] = useState(0);
  const [fetchRecord, setFetchRecord] = useState<FetchRecord | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const requestKey = `${query}#${attempt}`;
  const isChecking =
    hasValidQuery && (fetchRecord === null || fetchRecord.key !== requestKey);

  useEffect(() => {
    if (!hasValidQuery) return;

    const controller = new AbortController();
    let cancelled = false;

    submitVnPayReturn(query, controller.signal)
      .then((result) => {
        if (cancelled || controller.signal.aborted) return;
        setFetchRecord({ key: requestKey, result });
      })
      .catch((error: unknown) => {
        if (cancelled || controller.signal.aborted || isAbortError(error)) {
          return;
        }
        setFetchRecord({
          key: requestKey,
          result: { status: "failed" },
        });
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [hasValidQuery, query, requestKey]);

  const resolvedResult: VnPayReturnResult | null = !hasValidQuery
    ? INVALID_RESULT
    : isChecking
      ? null
      : (fetchRecord?.result ?? null);

  useEffect(() => {
    if (resolvedResult !== null) {
      headingRef.current?.focus();
    }
  }, [resolvedResult]);

  function handleReload() {
    setAttempt((count) => count + 1);
  }

  return (
    <div className="space-y-6">
      <nav aria-label={labels.breadcrumbNav}>
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <li>
            <Link
              href={`/${locale}`}
              className="inline-flex min-h-11 items-center hover:text-foreground focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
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

      <div aria-live="polite" aria-atomic="true">
        {isChecking || resolvedResult === null ? (
          <section
            role="status"
            className="mx-auto max-w-xl space-y-3 tile-3d p-6 text-center sm:p-8"
          >
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-primary-text">
              <ClockIcon className="size-6" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {labels.checkingHeading}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {labels.checkingBody}
            </p>
          </section>
        ) : resolvedResult.status === "ok" &&
          resolvedResult.outcome === "paid" ? (
          <section className="mx-auto max-w-xl space-y-5 tile-3d border-emerald-200 p-6 text-center sm:p-8 dark:border-emerald-900">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2Icon className="size-6" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="text-2xl font-bold tracking-tight text-foreground focus:outline-none sm:text-3xl"
              >
                {labels.paidHeading}
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {labels.paidBody}
              </p>
            </div>

            {resolvedResult.orderCode && (
              <div className="rounded-xl border border-border bg-muted px-4 py-3">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  {labels.orderCodeLabel}
                </p>
                <p className="mt-1 font-mono text-xl font-bold break-all text-foreground sm:text-2xl">
                  {resolvedResult.orderCode}
                </p>
              </div>
            )}

            <div className="flex flex-col items-center justify-center gap-3 pt-1 sm:flex-row">
              <Link
                href={`/${locale}/order-tracking`}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "min-h-12 w-full rounded-xl px-6 text-base font-bold press-3d sm:w-auto",
                )}
              >
                {labels.trackOrder}
              </Link>
              <Link
                href={`/${locale}`}
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "min-h-12 w-full rounded-xl px-6 text-base font-semibold sm:w-auto",
                )}
              >
                {labels.continueShopping}
              </Link>
            </div>
          </section>
        ) : resolvedResult.status === "ok" &&
          resolvedResult.outcome === "failed" ? (
          <section className="mx-auto max-w-xl space-y-5 tile-3d border-destructive/30 p-6 text-center sm:p-8">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <XCircleIcon className="size-6" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="text-2xl font-bold tracking-tight text-foreground focus:outline-none sm:text-3xl"
              >
                {labels.failedHeading}
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {labels.failedBody}
              </p>
            </div>

            {resolvedResult.orderCode && (
              <div className="rounded-xl border border-border bg-muted px-4 py-3">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  {labels.orderCodeLabel}
                </p>
                <p className="mt-1 font-mono text-xl font-bold break-all text-foreground sm:text-2xl">
                  {resolvedResult.orderCode}
                </p>
              </div>
            )}

            <div className="flex flex-col items-center justify-center gap-3 pt-1 sm:flex-row">
              <Link
                href={`/${locale}/order-tracking`}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "min-h-12 w-full rounded-xl px-6 text-base font-bold press-3d sm:w-auto",
                )}
              >
                {labels.tryAgainViaTracking}
              </Link>
              <Link
                href={`/${locale}`}
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "min-h-12 w-full rounded-xl px-6 text-base font-semibold sm:w-auto",
                )}
              >
                {labels.continueShopping}
              </Link>
            </div>
          </section>
        ) : resolvedResult.status === "ok" &&
          resolvedResult.outcome === "pending" ? (
          <section className="mx-auto max-w-xl space-y-5 tile-3d p-6 text-center sm:p-8">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-primary-text">
              <ClockIcon className="size-6" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="text-2xl font-bold tracking-tight text-foreground focus:outline-none sm:text-3xl"
              >
                {labels.pendingHeading}
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {labels.pendingBody}
              </p>
            </div>

            <div className="flex flex-col items-center justify-center gap-3 pt-1 sm:flex-row">
              <Button
                type="button"
                size="lg"
                onClick={handleReload}
                className="min-h-12 w-full cursor-pointer gap-2 rounded-xl px-6 text-base font-bold press-3d sm:w-auto"
              >
                <RefreshCwIcon className="size-4" aria-hidden="true" />
                <span>{labels.reload}</span>
              </Button>
              <Link
                href={`/${locale}/order-tracking`}
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "min-h-12 w-full rounded-xl px-6 text-base font-semibold sm:w-auto",
                )}
              >
                {labels.trackOrder}
              </Link>
            </div>
          </section>
        ) : resolvedResult.status === "ok" &&
          resolvedResult.outcome === "invalid" ? (
          <section className="mx-auto max-w-xl space-y-5 tile-3d p-6 text-center sm:p-8">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <AlertTriangleIcon className="size-6" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="text-2xl font-bold tracking-tight text-foreground focus:outline-none sm:text-3xl"
              >
                {labels.invalidHeading}
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {labels.invalidBody}
              </p>
            </div>

            <div className="flex flex-col items-center justify-center gap-3 pt-1 sm:flex-row">
              <Link
                href={`/${locale}/order-tracking`}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "min-h-12 w-full rounded-xl px-6 text-base font-bold press-3d sm:w-auto",
                )}
              >
                {labels.trackOrder}
              </Link>
              <Link
                href={`/${locale}`}
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "min-h-12 w-full rounded-xl px-6 text-base font-semibold sm:w-auto",
                )}
              >
                {labels.continueShopping}
              </Link>
            </div>
          </section>
        ) : (
          <section
            role="alert"
            className="mx-auto max-w-xl space-y-5 tile-3d border-destructive/30 p-6 text-center sm:p-8"
          >
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangleIcon className="size-6" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="text-2xl font-bold tracking-tight text-foreground focus:outline-none"
              >
                {labels.title}
              </h1>
              <p className="text-sm font-medium text-destructive sm:text-base">
                {resolvedResult.status === "tooManyRequests"
                  ? labels.tooManyRequests
                  : labels.networkError}
              </p>
            </div>

            <div className="flex flex-col items-center justify-center gap-3 pt-1 sm:flex-row">
              <Button
                type="button"
                size="lg"
                onClick={handleReload}
                className="min-h-12 w-full cursor-pointer gap-2 rounded-xl px-6 text-base font-bold press-3d sm:w-auto"
              >
                <RefreshCwIcon className="size-4" aria-hidden="true" />
                <span>{labels.reload}</span>
              </Button>
              <Link
                href={`/${locale}/order-tracking`}
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "min-h-12 w-full rounded-xl px-6 text-base font-semibold sm:w-auto",
                )}
              >
                {labels.trackOrder}
              </Link>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
