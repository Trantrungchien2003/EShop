"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangleIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { getOrder } from "@/lib/account/account-api";
import { getAccountHref, getSignInHref } from "@/lib/account/account-paths";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";
import type { OrderTracking } from "@/lib/orders/types";
import { cn } from "@/lib/utils";
import { formatVietnamTimeForLocale } from "@/lib/vietnam-time";

import type { OrderTrackingLabels } from "../types";
import { BankTransferCard } from "./bank-transfer-card";
import { OrderDetailsCard } from "./order-details-card";
import { AccountOrderSkeleton } from "./order-skeleton";
import { OrderStatusSteps } from "./order-status-steps";
import { VnPayPaymentCard } from "./vn-pay-payment-card";

type AccountOrderViewProps = {
  locale: Locale;
  code: string;
  labels: OrderTrackingLabels & {
    title: string;
    notFound: string;
    backToAccount: string;
    accountTitle: string;
    failed: string;
  };
};

type OrderState =
  | { kind: "loading" }
  | { kind: "unauthorized" }
  | { kind: "notFound" }
  | { kind: "error"; message: string }
  | { kind: "ready"; order: OrderTracking };

export function AccountOrderView({
  locale,
  code,
  labels,
}: AccountOrderViewProps) {
  const router = useRouter();
  const [state, setState] = useState<OrderState>({ kind: "loading" });
  const [reloadCount, setReloadCount] = useState(0);
  const alertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadOrder() {
      const result = await getOrder(code);
      if (cancelled) return;

      if (result.status === "ok") {
        setState({ kind: "ready", order: result.data });
        return;
      }

      if (result.status === "unauthorized") {
        setState({ kind: "unauthorized" });
        router.replace(
          getSignInHref(locale, "sign-in", window.location.pathname),
        );
        return;
      }

      if (result.status === "notFound") {
        setState({ kind: "notFound" });
        return;
      }

      if (result.status === "tooManyRequests") {
        setState({ kind: "error", message: labels.tooManyRequests });
        return;
      }

      setState({ kind: "error", message: labels.failed });
    }

    void loadOrder();

    return () => {
      cancelled = true;
    };
  }, [
    code,
    locale,
    router,
    labels.failed,
    labels.tooManyRequests,
    reloadCount,
  ]);

  useEffect(() => {
    if (state.kind === "notFound" || state.kind === "error") {
      alertRef.current?.focus();
    }
  }, [state]);

  if (state.kind === "loading" || state.kind === "unauthorized") {
    return <AccountOrderSkeleton />;
  }

  const accountHref = getAccountHref(locale);
  const displayCode = state.kind === "ready" ? state.order.code : code;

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
          <li>
            <Link
              href={accountHref}
              className="inline-flex min-h-10 items-center hover:text-foreground focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
            >
              {labels.accountTitle}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-medium text-foreground">
            {displayCode}
          </li>
        </ol>
      </nav>

      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight break-words text-foreground sm:text-3xl">
          {formatTemplate(labels.title, { code: displayCode })}
        </h1>
        {state.kind === "ready" && (
          <p className="text-sm text-muted-foreground">
            {formatTemplate(labels.placedAt, {
              time: formatVietnamTimeForLocale(state.order.createdAt, locale),
            })}{" "}
            ({labels.vietnamTimeSuffix})
          </p>
        )}
      </div>

      {(state.kind === "notFound" || state.kind === "error") && (
        <div className="max-w-2xl space-y-4">
          <div
            ref={alertRef}
            tabIndex={-1}
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm font-medium text-destructive focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <AlertTriangleIcon
              className="mt-0.5 size-5 shrink-0"
              aria-hidden="true"
            />
            <p>{state.kind === "notFound" ? labels.notFound : state.message}</p>
          </div>

          <div>
            <Link
              href={accountHref}
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "min-h-11 w-full px-5 sm:w-auto",
              )}
            >
              {labels.backToAccount}
            </Link>
          </div>
        </div>
      )}

      {state.kind === "ready" && (
        <div className="space-y-6">
          <OrderStatusSteps
            status={state.order.status}
            history={state.order.history}
            locale={locale}
            labels={labels}
          />

          <BankTransferCard order={state.order} labels={labels} />

          <VnPayPaymentCard
            order={state.order}
            phone={null}
            locale={locale}
            labels={labels}
            onReloadOrder={() => setReloadCount((count) => count + 1)}
          />

          <OrderDetailsCard
            order={state.order}
            originalPriceLabel={labels.originalPrice}
            labels={labels}
          />

          <div>
            <Link
              href={accountHref}
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "min-h-11 w-full px-5 sm:w-auto",
              )}
            >
              {labels.backToAccount}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
