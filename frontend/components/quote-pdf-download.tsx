"use client";

import { useState } from "react";
import { FileDown } from "lucide-react";

import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import type { CartItem } from "@/lib/cart/cart-storage";
import type { Currency } from "@/lib/format-price";
import { formatTemplate } from "@/lib/format-template";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import {
  downloadQuotePdf,
  MAX_QUOTE_CUSTOMER_NAME_LENGTH,
} from "@/lib/quotes/download-quote-pdf";

export type QuotePdfLabels = Dictionary["quotePdf"];

type QuotePdfDownloadProps = {
  language: Locale;
  currency: Currency;
  items: readonly CartItem[];
  labels: QuotePdfLabels;
  disabled?: boolean;
};

type DownloadFeedback =
  { kind: "success"; message: string } | { kind: "error"; message: string };

export function QuotePdfDownload({
  language,
  currency,
  items,
  labels,
  disabled = false,
}: QuotePdfDownloadProps) {
  const [customerName, setCustomerName] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [feedback, setFeedback] = useState<DownloadFeedback | null>(null);

  const isDisabled = disabled || isDownloading || items.length === 0;

  function handleNameChange(nextValue: string) {
    setCustomerName(nextValue);
    if (
      fieldError !== null &&
      nextValue.length <= MAX_QUOTE_CUSTOMER_NAME_LENGTH
    ) {
      setFieldError(null);
    }
    if (feedback !== null) {
      setFeedback(null);
    }
  }

  async function handleDownload() {
    if (isDisabled) return;

    if (customerName.length > MAX_QUOTE_CUSTOMER_NAME_LENGTH) {
      setFieldError(
        formatTemplate(labels.customerNameTooLong, {
          max: MAX_QUOTE_CUSTOMER_NAME_LENGTH,
        }),
      );
      setFeedback(null);
      return;
    }

    setFieldError(null);
    setFeedback(null);
    setIsDownloading(true);

    const result = await downloadQuotePdf({
      language,
      currency,
      items,
      customerName,
    });

    setIsDownloading(false);

    if (result.ok) {
      setFeedback({ kind: "success", message: labels.downloaded });
      return;
    }

    const message =
      result.error === "invalid"
        ? labels.errorInvalid
        : result.error === "rateLimited"
          ? labels.errorRateLimited
          : labels.errorFailed;
    setFeedback({ kind: "error", message });
  }

  return (
    <div className="space-y-3">
      <TextField
        label={labels.customerNameLabel}
        hint={labels.customerNameHint}
        error={fieldError}
        type="text"
        autoComplete="organization"
        maxLength={MAX_QUOTE_CUSTOMER_NAME_LENGTH}
        disabled={isDownloading}
        value={customerName}
        className="h-11 bg-background text-base sm:h-10 md:text-sm"
        onChange={(event) => handleNameChange(event.target.value)}
      />

      <Button
        type="button"
        variant="outline"
        disabled={isDisabled}
        onClick={handleDownload}
        className="min-h-11 w-full cursor-pointer sm:min-h-10"
      >
        <FileDown className="size-4" aria-hidden="true" />
        <span>{isDownloading ? labels.downloading : labels.download}</span>
      </Button>

      {feedback?.kind === "success" && (
        <div
          role="status"
          className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm text-foreground"
        >
          {feedback.message}
        </div>
      )}

      {feedback?.kind === "error" && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive"
        >
          {feedback.message}
        </div>
      )}
    </div>
  );
}
