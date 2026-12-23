import type { Locale } from "@/lib/i18n/locales";
import { normalizeSerialNumber } from "@/lib/serial-numbers";

import type { WarrantyLookupInfo } from "./types";

export type WarrantyLookupResult =
  | { status: "found"; warranty: WarrantyLookupInfo }
  | { status: "notFound" }
  | { status: "tooManyRequests" }
  | { status: "failed" };

function isWarrantyLookupInfo(value: unknown): value is WarrantyLookupInfo {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.serialNumber === "string" &&
    typeof record.sku === "string" &&
    typeof record.productName === "string" &&
    typeof record.startDate === "string" &&
    typeof record.endDate === "string" &&
    typeof record.isCovered === "boolean"
  );
}

/** Parses the HTTP status and JSON body returned by POST /api/warranty/lookup. */
export function parseWarrantyLookupResponse(
  status: number,
  body: unknown,
): WarrantyLookupResult {
  if (status === 200 && isWarrantyLookupInfo(body)) {
    return { status: "found", warranty: body };
  }
  if (status === 404) {
    return { status: "notFound" };
  }
  if (status === 429) {
    return { status: "tooManyRequests" };
  }
  return { status: "failed" };
}

/** Looks up warranty status via POST /api/warranty/lookup so the serial never enters a URL. */
export async function lookupWarranty(params: {
  serialNumber: string;
  language: Locale;
  signal?: AbortSignal;
}): Promise<WarrantyLookupResult> {
  try {
    const response = await fetch("/api/warranty/lookup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        serialNumber: normalizeSerialNumber(params.serialNumber),
        language: params.language,
      }),
      signal: params.signal,
    });

    let body: unknown = null;
    try {
      const text = await response.text();
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }

    return parseWarrantyLookupResponse(response.status, body);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    return { status: "failed" };
  }
}
