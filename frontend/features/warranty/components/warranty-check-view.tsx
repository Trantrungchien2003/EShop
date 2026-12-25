"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertTriangleIcon, SearchIcon } from "lucide-react";
import Link from "next/link";

import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/locales";
import {
  isValidSerialNumber,
  normalizeSerialNumber,
} from "@/lib/serial-numbers";
import { formatVietnamDateForLocale } from "@/lib/vietnam-time";

import { lookupWarranty } from "../lookup-warranty";
import type { WarrantyCheckLabels, WarrantyLookupInfo } from "../types";

type WarrantyCheckViewProps = {
  locale: Locale;
  labels: WarrantyCheckLabels;
};

type LookupState =
  | { kind: "idle" }
  | { kind: "found"; warranty: WarrantyLookupInfo; seq: number }
  | { kind: "notFound"; seq: number }
  | { kind: "error"; message: string; seq: number };

export function WarrantyCheckView({ locale, labels }: WarrantyCheckViewProps) {
  const [serialNumber, setSerialNumber] = useState("");
  const [serialError, setSerialError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lookupState, setLookupState] = useState<LookupState>({ kind: "idle" });

  const serialRef = useRef<HTMLInputElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const errorAlertRef = useRef<HTMLDivElement>(null);
  const lookupSeqRef = useRef(0);

  useEffect(() => {
    if (lookupState.kind === "found") {
      resultHeadingRef.current?.focus();
    } else if (
      lookupState.kind === "notFound" ||
      lookupState.kind === "error"
    ) {
      errorAlertRef.current?.focus();
    }
  }, [lookupState]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const normalized = normalizeSerialNumber(serialNumber);
    if (!normalized) {
      setSerialError(labels.serialRequired);
      serialRef.current?.focus();
      return;
    }

    if (!isValidSerialNumber(normalized)) {
      setSerialError(labels.serialInvalid);
      serialRef.current?.focus();
      return;
    }

    setSerialError(null);
    setSubmitting(true);
    const result = await lookupWarranty({
      serialNumber: normalized,
      language: locale,
    });
    setSubmitting(false);

    lookupSeqRef.current += 1;
    const seq = lookupSeqRef.current;

    if (result.status === "found") {
      setLookupState({
        kind: "found",
        warranty: result.warranty,
        seq,
      });
      return;
    }

    if (result.status === "notFound") {
      setLookupState({ kind: "notFound", seq });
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
        <TextField
          ref={serialRef}
          label={labels.serialLabel}
          hint={labels.serialHint}
          name="serialNumber"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          required
          disabled={submitting}
          placeholder={labels.serialPlaceholder}
          value={serialNumber}
          error={serialError}
          className="h-11 font-mono text-base sm:h-10 md:text-sm"
          onChange={(event) => {
            setSerialNumber(event.target.value);
            if (serialError) setSerialError(null);
            // A result belongs to the serial it was looked up for.
            setLookupState({ kind: "idle" });
          }}
        />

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
        {lookupState.kind === "notFound" && (
          <div
            ref={errorAlertRef}
            tabIndex={-1}
            role="alert"
            className="flex max-w-2xl items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <AlertTriangleIcon
              className="mt-0.5 size-5 shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-1">
              <p className="font-medium">{labels.notFound}</p>
              <Link
                href={`/${locale}/contact`}
                className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:opacity-80 focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
              >
                {labels.contactLink}
              </Link>
            </div>
          </div>
        )}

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
            aria-labelledby="warranty-result-heading"
            className="max-w-2xl min-w-0 space-y-5 rounded-xl border border-border bg-card p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div className="min-w-0 flex-1 space-y-1">
                <h2
                  id="warranty-result-heading"
                  ref={resultHeadingRef}
                  tabIndex={-1}
                  className="text-lg font-bold tracking-tight break-words text-foreground focus:outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring sm:text-xl"
                >
                  {lookupState.warranty.productName}
                </h2>
                <p className="text-sm break-all text-muted-foreground">
                  {labels.skuLabel}:{" "}
                  <span className="font-mono font-medium text-foreground">
                    {lookupState.warranty.sku}
                  </span>
                </p>
              </div>

              <Badge
                variant={
                  lookupState.warranty.isCovered ? "default" : "secondary"
                }
                className={
                  lookupState.warranty.isCovered
                    ? "h-auto px-3 py-1 text-xs font-semibold"
                    : "h-auto border-border bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground"
                }
              >
                {lookupState.warranty.isCovered
                  ? labels.statusCovered
                  : labels.statusExpired}
              </Badge>
            </div>

            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="min-w-0 sm:col-span-2">
                <dt className="text-muted-foreground">
                  {labels.resultSerialLabel}
                </dt>
                <dd className="mt-0.5 font-mono font-semibold break-all text-foreground">
                  {lookupState.warranty.serialNumber}
                </dd>
              </div>

              <div className="min-w-0">
                <dt className="text-muted-foreground">
                  {labels.startDateLabel}
                </dt>
                <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                  {formatVietnamDateForLocale(
                    lookupState.warranty.startDate,
                    locale,
                  )}
                </dd>
              </div>

              <div className="min-w-0">
                <dt className="text-muted-foreground">{labels.endDateLabel}</dt>
                <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                  {formatVietnamDateForLocale(
                    lookupState.warranty.endDate,
                    locale,
                  )}
                </dd>
              </div>
            </dl>
          </section>
        )}
      </div>

      <div className="max-w-2xl rounded-xl border border-border bg-card p-5 text-sm">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-foreground">
          <span className="font-medium">{labels.troublePrompt}</span>
          <Link
            href={`/${locale}/repair-request`}
            className="inline-flex min-h-11 items-center font-semibold text-primary-text underline underline-offset-4 hover:text-primary-hover-text focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
          >
            {labels.repairRequestLink}
          </Link>
        </p>
      </div>
    </div>
  );
}
