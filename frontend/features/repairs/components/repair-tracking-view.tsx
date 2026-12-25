"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  CircleIcon,
  SearchIcon,
} from "lucide-react";
import Link from "next/link";

import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";
import { formatVietnamTimeForLocale } from "@/lib/vietnam-time";

import { lookupRepair } from "../lookup-repair";
import {
  REPAIR_PROGRESS_STEPS,
  type RepairStatus,
  type RepairTrackingInfo,
  type RepairTrackingLabels,
} from "../types";

type RepairTrackingViewProps = {
  locale: Locale;
  labels: RepairTrackingLabels;
};

type LookupState =
  | { kind: "idle" }
  | { kind: "found"; ticket: RepairTrackingInfo; seq: number }
  | { kind: "error"; message: string; seq: number };

function getStatusBadgeClass(status: RepairStatus): string {
  switch (status) {
    case "ready":
    case "returned":
      return "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200";
    case "checking":
    case "repairing":
      return "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200";
    case "rejected":
    case "cancelled":
      return "border-border bg-muted text-muted-foreground";
    default:
      return "border-border bg-accent text-primary-text";
  }
}

export function RepairTrackingView({
  locale,
  labels,
}: RepairTrackingViewProps) {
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
    const result = await lookupRepair({
      code: trimmedCode,
      phone: trimmedPhone,
    });
    setSubmitting(false);

    lookupSeqRef.current += 1;
    const seq = lookupSeqRef.current;

    if (result.status === "found") {
      setLookupState({ kind: "found", ticket: result.ticket, seq });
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

  return (
    <div className="space-y-8">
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

      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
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
        className="max-w-2xl space-y-4 rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)]"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <TextField
              ref={codeRef}
              label={labels.codeLabel}
              name="code"
              type="text"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              required
              disabled={submitting}
              placeholder={labels.codePlaceholder}
              value={code}
              error={codeError}
              className="h-11 font-mono text-base sm:h-10 md:text-sm"
              onChange={(event) => {
                setCode(event.target.value);
                if (codeError) setCodeError(null);
              }}
            />
          </div>

          <div className="min-w-0">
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
        </div>

        <div>
          <Button
            type="submit"
            size="lg"
            disabled={submitting}
            className="min-h-11 w-full cursor-pointer gap-2 px-6 text-base font-semibold sm:min-h-10 sm:w-auto"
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
            <p className="min-w-0">{lookupState.message}</p>
          </div>
        )}

        {lookupState.kind === "found" && (
          <section
            aria-labelledby="repair-result-heading"
            className="max-w-3xl min-w-0 space-y-6 rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div className="min-w-0 flex-1 space-y-1">
                <h2
                  id="repair-result-heading"
                  ref={resultHeadingRef}
                  tabIndex={-1}
                  className="text-xl font-extrabold tracking-tight break-words text-foreground focus:outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring sm:text-2xl"
                >
                  {formatTemplate(labels.resultHeading, {
                    code: lookupState.ticket.code,
                  })}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {labels.vietnamTimeSuffix}
                </p>
              </div>

              <Badge
                variant="outline"
                className={`h-auto px-3 py-1 text-xs font-semibold ${getStatusBadgeClass(lookupState.ticket.status)}`}
              >
                {labels.statuses[lookupState.ticket.status]}
              </Badge>
            </div>

            {lookupState.ticket.status !== "rejected" &&
              lookupState.ticket.status !== "cancelled" && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-foreground">
                    {labels.statusHeading}
                  </h3>
                  <ol className="grid gap-2.5 sm:grid-cols-5">
                    {REPAIR_PROGRESS_STEPS.map((step, index) => {
                      const currentIndex = REPAIR_PROGRESS_STEPS.indexOf(
                        lookupState.ticket.status,
                      );
                      const isCurrent = index === currentIndex;
                      const isReached = index <= currentIndex;
                      return (
                        <li
                          key={step}
                          aria-current={isCurrent ? "step" : undefined}
                          className={
                            isCurrent
                              ? "flex items-center gap-2 rounded-lg border-2 border-primary bg-accent p-2.5 sm:flex-col sm:items-start"
                              : isReached
                                ? "flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 sm:flex-col sm:items-start dark:border-emerald-900 dark:bg-emerald-950/60"
                                : "flex items-center gap-2 rounded-lg border border-border bg-muted/40 p-2.5 sm:flex-col sm:items-start"
                          }
                        >
                          {isReached ? (
                            <CheckCircle2Icon
                              className={
                                isCurrent
                                  ? "size-4 shrink-0 text-primary-text"
                                  : "size-4 shrink-0 text-emerald-700 dark:text-emerald-300"
                              }
                              aria-hidden="true"
                            />
                          ) : (
                            <CircleIcon
                              className="size-4 shrink-0 text-muted-foreground/50"
                              aria-hidden="true"
                            />
                          )}
                          <span
                            className={
                              isReached
                                ? "text-xs font-semibold text-foreground"
                                : "text-xs font-medium text-muted-foreground"
                            }
                          >
                            {labels.statuses[step]}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}

            <dl className="grid gap-4 border-t border-border pt-5 text-sm sm:grid-cols-2">
              {lookupState.ticket.productName && (
                <div className="min-w-0 sm:col-span-2">
                  <dt className="text-muted-foreground">
                    {labels.productLabel}
                  </dt>
                  <dd className="mt-0.5 font-semibold break-words text-foreground">
                    {lookupState.ticket.productName}
                  </dd>
                </div>
              )}

              {lookupState.ticket.productText && (
                <div className="min-w-0 sm:col-span-2">
                  <dt className="text-muted-foreground">
                    {lookupState.ticket.productName
                      ? labels.productDescriptionLabel
                      : labels.productLabel}
                  </dt>
                  <dd className="mt-0.5 font-medium break-words text-foreground">
                    {lookupState.ticket.productText}
                  </dd>
                </div>
              )}

              {lookupState.ticket.serialNumber && (
                <div className="min-w-0">
                  <dt className="text-muted-foreground">
                    {labels.serialLabel}
                  </dt>
                  <dd className="mt-0.5 font-mono font-semibold break-all text-foreground">
                    {lookupState.ticket.serialNumber}
                  </dd>
                </div>
              )}

              <div className="min-w-0">
                <dt className="text-muted-foreground">
                  {labels.warrantyLabel}
                </dt>
                <dd className="mt-1">
                  {lookupState.ticket.isUnderWarranty === true ? (
                    <Badge
                      variant="outline"
                      className="border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
                    >
                      {labels.warrantyCovered}
                    </Badge>
                  ) : lookupState.ticket.isUnderWarranty === false ? (
                    <Badge
                      variant="outline"
                      className="border-border bg-muted text-muted-foreground"
                    >
                      {labels.warrantyExpired}
                    </Badge>
                  ) : (
                    <span className="font-medium text-muted-foreground">
                      {labels.warrantyUnknown}
                    </span>
                  )}
                </dd>
              </div>

              <div className="min-w-0">
                <dt className="text-muted-foreground">
                  {labels.createdAtLabel}
                </dt>
                <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                  {formatVietnamTimeForLocale(
                    lookupState.ticket.createdAt,
                    locale,
                  )}
                </dd>
              </div>

              <div className="min-w-0">
                <dt className="text-muted-foreground">
                  {labels.updatedAtLabel}
                </dt>
                <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                  {formatVietnamTimeForLocale(
                    lookupState.ticket.updatedAt,
                    locale,
                  )}
                </dd>
              </div>
            </dl>

            {lookupState.ticket.history.length > 0 && (
              <div className="space-y-3 border-t border-border pt-5">
                <h3 className="text-sm font-bold text-foreground">
                  {labels.historyHeading}
                </h3>
                <ol className="space-y-3 border-l-2 border-border pl-4 text-sm">
                  {lookupState.ticket.history.map((entry, index) => (
                    <li
                      key={`${entry.status}-${entry.createdAt}-${index}`}
                      className="relative flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 -left-[1.3125rem] size-2.5 rounded-full border-2 border-card bg-primary"
                      />
                      <span className="font-semibold text-foreground">
                        {labels.statuses[entry.status]}
                      </span>
                      <time
                        dateTime={entry.createdAt}
                        className="text-xs text-muted-foreground tabular-nums"
                      >
                        {formatVietnamTimeForLocale(entry.createdAt, locale)}
                      </time>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </section>
        )}
      </div>

      <div className="max-w-2xl rounded-xl border border-border bg-card p-5 text-sm shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-foreground">
          <span className="font-medium">{labels.newRequestPrompt}</span>
          <Link
            href={`/${locale}/repair-request`}
            className="inline-flex min-h-11 items-center font-semibold text-primary-text underline underline-offset-4 hover:text-primary-hover-text focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
          >
            {labels.newRequestLink}
          </Link>
        </p>
      </div>
    </div>
  );
}
