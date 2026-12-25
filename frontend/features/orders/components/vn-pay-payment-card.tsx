"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangleIcon, CreditCardIcon, InfoIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatPrice, fromApiCurrency } from "@/lib/format-price";
import { formatTemplate } from "@/lib/format-template";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { OrderTracking } from "@/lib/orders/types";
import { createVnPayPayment } from "@/lib/payments/vnpay-api";

type VnPayPaymentCardProps = {
  order: OrderTracking;
  /** The phone number used on the tracking page, or null for a signed-in customer's account order. */
  phone: string | null;
  locale: Locale;
  labels: Dictionary["orderTracking"];
  onReloadOrder?: () => void;
};

/**
 * Shows the VNPay online payment button once staff have confirmed the shipping fee (`canPayOnline`),
 * or explains the next step while the order is still waiting for confirmation.
 */
export function VnPayPaymentCard({
  order,
  phone,
  locale,
  labels,
  onReloadOrder,
}: VnPayPaymentCardProps) {
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const errorAlertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (errorMessage) {
      errorAlertRef.current?.focus();
    }
  }, [errorMessage]);

  if (
    order.paymentMethod !== "vnPay" ||
    order.paymentStatus === "paid" ||
    order.status === "cancelled" ||
    order.status === "completed"
  ) {
    return null;
  }

  if (!order.canPayOnline) {
    return (
      <section
        aria-labelledby="vnpay-pending-heading"
        className="flex items-start gap-3 tile-3d p-4 text-sm text-foreground sm:p-5"
      >
        <InfoIcon
          className="mt-0.5 size-5 shrink-0 text-primary-text"
          aria-hidden="true"
        />
        <div className="min-w-0 space-y-1">
          <h2 id="vnpay-pending-heading" className="font-bold text-foreground">
            {labels.vnPayHeading}
          </h2>
          <p className="leading-relaxed text-muted-foreground">
            {labels.vnPayPendingNotice}
          </p>
        </div>
      </section>
    );
  }

  const currency = fromApiCurrency(order.currency);
  const formattedAmount = formatPrice(order.amountDue, currency);

  async function handlePayOnline() {
    if (submittingRef.current) return;

    submittingRef.current = true;
    setSubmitting(true);
    setErrorMessage(null);

    const result = await createVnPayPayment({
      code: order.code,
      phone,
      language: locale,
    });

    if (result.status === "ready") {
      window.location.assign(result.paymentUrl);
      return;
    }

    submittingRef.current = false;
    setSubmitting(false);

    if (result.status === "notFound") {
      setErrorMessage(labels.vnPayNotFound);
      return;
    }

    if (result.status === "notPayable") {
      setErrorMessage(labels.vnPayNotPayable);
      onReloadOrder?.();
      return;
    }

    if (result.status === "tooManyRequests") {
      setErrorMessage(labels.vnPayTooManyRequests);
      return;
    }

    setErrorMessage(labels.vnPayFailed);
  }

  return (
    <section
      aria-labelledby="vnpay-ready-heading"
      className="space-y-4 tile-3d border-primary/30 p-5 sm:p-6"
    >
      <div className="flex items-start gap-2.5">
        <CreditCardIcon
          className="mt-0.5 size-5 shrink-0 text-primary-text"
          aria-hidden="true"
        />
        <div className="min-w-0 space-y-1">
          <h2
            id="vnpay-ready-heading"
            className="text-lg font-bold tracking-tight text-foreground"
          >
            {labels.vnPayHeading}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {labels.vnPayReadyNote}
          </p>
        </div>
      </div>

      {errorMessage && (
        <div
          ref={errorAlertRef}
          tabIndex={-1}
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-sm font-medium text-destructive focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AlertTriangleIcon
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <p>{errorMessage}</p>
        </div>
      )}

      <div>
        <Button
          type="button"
          size="lg"
          disabled={submitting}
          onClick={() => void handlePayOnline()}
          className="min-h-12 w-full cursor-pointer gap-2 rounded-xl px-6 text-base font-bold price press-3d sm:w-auto"
        >
          <CreditCardIcon className="size-4 shrink-0" aria-hidden="true" />
          <span>
            {submitting
              ? labels.vnPayRedirecting
              : formatTemplate(labels.vnPayPayButton, {
                  amount: formattedAmount,
                })}
          </span>
        </Button>
      </div>
    </section>
  );
}
