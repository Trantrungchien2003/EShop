"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertTriangleIcon, SearchIcon } from "lucide-react";
import Link from "next/link";

import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";
import type { OrderTracking } from "@/lib/orders/types";
import { formatVietnamTimeForLocale } from "@/lib/vietnam-time";

import { lookupOrder } from "../lookup-order";
import type { OrderTrackingLabels } from "../types";
import { BankTransferCard } from "./bank-transfer-card";
import { OrderDetailsCard } from "./order-details-card";
import { OrderStatusSteps } from "./order-status-steps";
import { VnPayPaymentCard } from "./vn-pay-payment-card";

type OrderTrackingViewProps = {
  locale: Locale;
  labels: OrderTrackingLabels;
};

type LookupState =
  | { kind: "idle" }
  | { kind: "found"; order: OrderTracking; phone: string; seq: number }
  | { kind: "error"; message: string; seq: number };

export function OrderTrackingView({ locale, labels }: OrderTrackingViewProps) {
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lookupState, setLookupState] = useState<LookupState>({ kind: "idle" });

  const codeRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const errorAlertRef = useRef<HTMLDivElement>(null);
  const lookupSeqRef = useRef(0);

  useEffect(() => {
    if (lookupState.kind === "found") {
      resultHeadingRef.current?.focus();
    } else if (lookupState.kind === "error") {
      errorAlertRef.current?.focus();
    }
  }, [lookupState]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const trimmedCode = code.trim();
    const trimmedPhone = phone.trim();

    const nextCodeError = trimmedCode ? null : labels.codeRequired;
    const nextPhoneError = trimmedPhone ? null : labels.phoneRequired;
    setCodeError(nextCodeError);
    setPhoneError(nextPhoneError);

    if (nextCodeError) {
      codeRef.current?.focus();
      return;
    }
    if (nextPhoneError) {
      phoneRef.current?.focus();
      return;
    }

    setSubmitting(true);
    const result = await lookupOrder({
      code: trimmedCode,
      phone: trimmedPhone,
    });
    setSubmitting(false);

    lookupSeqRef.current += 1;
    const seq = lookupSeqRef.current;

    if (result.status === "found") {
      setLookupState({
        kind: "found",
        order: result.order,
        phone: trimmedPhone,
        seq,
      });
      return;
    }

    if (result.status === "notFound") {
      setLookupState({ kind: "error", message: labels.notFound, seq });
      return;
    }

    if (result.status === "tooManyRequests") {
      setLookupState({ kind: "error", message: labels.tooManyRequests, seq });
      return;
    }

    setLookupState({ kind: "error", message: labels.lookupError, seq });
  }

  async function handleReloadFoundOrder() {
    if (lookupState.kind !== "found") return;
    const { order, phone: matchedPhone, seq } = lookupState;
    const result = await lookupOrder({
      code: order.code,
      phone: matchedPhone,
    });
    if (result.status === "found") {
      setLookupState({
        kind: "found",
        order: result.order,
        phone: matchedPhone,
        seq,
      });
    }
  }

  return (
    <div className="space-y-8">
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

      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {labels.title}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {labels.intro}
        </p>
      </div>

      <form
        method="post"
        noValidate
        onSubmit={handleSubmit}
        className="max-w-2xl space-y-4 rounded-xl border border-border bg-card p-5"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            ref={codeRef}
            label={labels.codeLabel}
            name="code"
            type="text"
            autoComplete="off"
            spellCheck={false}
            required
            disabled={submitting}
            placeholder={labels.codePlaceholder}
            value={code}
            error={codeError}
            className="h-11 text-base sm:h-10 md:text-sm"
            onChange={(event) => {
              setCode(event.target.value);
              if (codeError) setCodeError(null);
            }}
          />

          <TextField
            ref={phoneRef}
            label={labels.phoneLabel}
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            disabled={submitting}
            placeholder={labels.phonePlaceholder}
            value={phone}
            error={phoneError}
            className="h-11 text-base sm:h-10 md:text-sm"
            onChange={(event) => {
              setPhone(event.target.value);
              if (phoneError) setPhoneError(null);
            }}
          />
        </div>

        <div>
          <Button
            type="submit"
            size="lg"
            disabled={submitting}
            className="min-h-11 w-full cursor-pointer gap-2 px-6 text-base font-semibold sm:w-auto"
          >
            <SearchIcon className="size-4" aria-hidden="true" />
            <span>{submitting ? labels.submitting : labels.submit}</span>
          </Button>
        </div>
      </form>

      <div aria-live="polite" aria-atomic="false" className="space-y-6">
        {lookupState.kind === "error" && (
          <div
            ref={errorAlertRef}
            tabIndex={-1}
            role="alert"
            className="flex max-w-2xl items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm font-medium text-destructive focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <AlertTriangleIcon
              className="mt-0.5 size-5 shrink-0"
              aria-hidden="true"
            />
            <p>{lookupState.message}</p>
          </div>
        )}

        {lookupState.kind === "found" && (
          <div className="space-y-6">
            <div className="space-y-1">
              <h2
                ref={resultHeadingRef}
                tabIndex={-1}
                className="text-xl font-bold tracking-tight break-words text-foreground focus:outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring sm:text-2xl"
              >
                {formatTemplate(labels.resultHeading, {
                  code: lookupState.order.code,
                })}
              </h2>
              <p className="text-sm text-muted-foreground">
                {formatTemplate(labels.placedAt, {
                  time: formatVietnamTimeForLocale(
                    lookupState.order.createdAt,
                    locale,
                  ),
                })}{" "}
                ({labels.vietnamTimeSuffix})
              </p>
            </div>

            <OrderStatusSteps
              status={lookupState.order.status}
              history={lookupState.order.history}
              locale={locale}
              labels={labels}
            />

            <BankTransferCard order={lookupState.order} labels={labels} />

            <VnPayPaymentCard
              order={lookupState.order}
              phone={lookupState.phone}
              locale={locale}
              labels={labels}
              onReloadOrder={() => void handleReloadFoundOrder()}
            />

            <OrderDetailsCard
              order={lookupState.order}
              originalPriceLabel={labels.originalPrice}
              labels={labels}
            />
          </div>
        )}
      </div>
    </div>
  );
}
