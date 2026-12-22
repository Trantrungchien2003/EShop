import type { CartItem } from "@/lib/cart/cart-storage";
import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

/** Repeats QuoteService.MaxCustomerNameLength in the API. */
export const MAX_QUOTE_CUSTOMER_NAME_LENGTH = 100;

export type QuotePdfError = "invalid" | "rateLimited" | "failed";

export type QuotePdfResult = { ok: true } | { ok: false; error: QuotePdfError };

export type DownloadQuotePdfParams = {
  language: Locale;
  currency: Currency;
  items: readonly CartItem[];
  /** Printed after "To" on the quote; empty for none. */
  customerName?: string;
};

const SAFE_FILE_NAME = /^[a-z0-9-]{1,60}\.pdf$/;

/**
 * Takes the file name the API gives, when it is a plain one such as
 * "bao-gia-20261222.pdf", and the fallback otherwise.
 */
export function readPdfFileName(
  contentDisposition: string | null,
  fallback: string,
): string {
  const match = contentDisposition?.match(/filename="?([^";]+)"?/i);
  const fileName = match?.[1].trim().toLowerCase();
  return fileName && SAFE_FILE_NAME.test(fileName) ? fileName : fallback;
}

/**
 * Asks the API for a PDF quote of these products and saves it. Sends only ids
 * and quantities: the server prices the quote, as it does a cart.
 */
export async function downloadQuotePdf({
  language,
  currency,
  items,
  customerName,
}: DownloadQuotePdfParams): Promise<QuotePdfResult> {
  let response: Response;
  try {
    response = await fetch("/api/quotes/pdf", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        language,
        currency: currency.toLowerCase(),
        items: items.map(({ productId, quantity }) => ({
          productId,
          quantity,
        })),
        customerName: customerName?.trim() || null,
      }),
    });
  } catch {
    return { ok: false, error: "failed" };
  }

  if (response.status === 400) return { ok: false, error: "invalid" };
  if (response.status === 429) return { ok: false, error: "rateLimited" };
  if (!response.ok) return { ok: false, error: "failed" };

  let blob: Blob;
  try {
    blob = await response.blob();
  } catch {
    return { ok: false, error: "failed" };
  }

  const fallback = language === "vi" ? "bao-gia.pdf" : "quote.pdf";
  saveFile(
    blob,
    readPdfFileName(response.headers.get("content-disposition"), fallback),
  );
  return { ok: true };
}

function saveFile(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  // Some browsers read the file after click() returns.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
