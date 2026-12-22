import type { Locale } from "@/lib/i18n/locales";

export const MAX_VNPAY_RETURN_QUERY_LENGTH = 4000;

export type CreateVnPayPaymentParams = {
  code: string;
  phone: string | null;
  language: Locale;
};

export type CreateVnPayPaymentResult =
  | { status: "ready"; paymentUrl: string }
  | { status: "notFound" }
  | { status: "notPayable" }
  | { status: "tooManyRequests" }
  | { status: "failed" };

export type VnPayReturnStatus = "paid" | "failed" | "pending" | "invalid";

export type VnPayReturnResult =
  | {
      status: "ok";
      outcome: VnPayReturnStatus;
      orderCode: string | null;
    }
  | { status: "tooManyRequests" }
  | { status: "failed" };

const VALID_RETURN_STATUSES: readonly VnPayReturnStatus[] = [
  "paid",
  "failed",
  "pending",
  "invalid",
];

function isVnPayReturnStatus(value: unknown): value is VnPayReturnStatus {
  return (
    typeof value === "string" &&
    VALID_RETURN_STATUSES.some((status) => status === value)
  );
}

/** Ensures a payment redirect URL uses http(s) and never a script or relative scheme. */
export function isSafePaymentUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/** Parses GET /api/payments/vnpay/status. Any non-200 or invalid body treats VNPay as off. */
export function parseVnPayStatusResponse(
  status: number,
  body: unknown,
): boolean {
  if (status !== 200 || typeof body !== "object" || body === null) {
    return false;
  }
  const record = body as Record<string, unknown>;
  return record.enabled === true;
}

/** Checks whether VNPay online payment is enabled in the browser. */
export async function fetchVnPayStatus(signal?: AbortSignal): Promise<boolean> {
  try {
    const response = await fetch("/api/payments/vnpay/status", {
      cache: "no-store",
      signal,
    });
    if (!response.ok) return false;
    const body: unknown = await response.json().catch(() => null);
    return parseVnPayStatusResponse(response.status, body);
  } catch {
    return false;
  }
}

/** Parses the HTTP status and JSON body returned by POST /api/payments/vnpay. */
export function parseCreateVnPayPaymentResponse(
  status: number,
  body: unknown,
): CreateVnPayPaymentResult {
  if (status === 200 && typeof body === "object" && body !== null) {
    const record = body as Record<string, unknown>;
    if (isSafePaymentUrl(record.paymentUrl)) {
      return { status: "ready", paymentUrl: record.paymentUrl.trim() };
    }
    return { status: "failed" };
  }

  if (status === 404) {
    return { status: "notFound" };
  }

  if (status === 409) {
    return { status: "notPayable" };
  }

  if (status === 429) {
    return { status: "tooManyRequests" };
  }

  return { status: "failed" };
}

/** Requests a signed VNPay payment URL for a confirmed unpaid order. */
export async function createVnPayPayment(
  params: CreateVnPayPaymentParams,
): Promise<CreateVnPayPaymentResult> {
  try {
    const trimmedPhone = params.phone?.trim() ?? "";
    const response = await fetch("/api/payments/vnpay", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        code: params.code.trim(),
        phone: trimmedPhone.length > 0 ? trimmedPhone : null,
        language: params.language,
      }),
    });

    let body: unknown = null;
    try {
      const text = await response.text();
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }

    return parseCreateVnPayPaymentResponse(response.status, body);
  } catch {
    return { status: "failed" };
  }
}

/** Normalizes the raw query string (stripping any leading "?") before posting to the return endpoint. */
export function normalizeVnPayReturnQuery(rawQuery: string): string {
  return rawQuery.trim().replace(/^\?+/, "");
}

/** Parses the HTTP status and JSON body returned by POST /api/payments/vnpay/return. */
export function parseVnPayReturnResponse(
  status: number,
  body: unknown,
): VnPayReturnResult {
  if (status === 200 && typeof body === "object" && body !== null) {
    const record = body as Record<string, unknown>;
    if (isVnPayReturnStatus(record.status)) {
      const orderCode =
        typeof record.orderCode === "string" &&
        record.orderCode.trim().length > 0
          ? record.orderCode.trim()
          : null;
      return {
        status: "ok",
        outcome: record.status,
        orderCode,
      };
    }
    return { status: "failed" };
  }

  if (status === 400) {
    return { status: "ok", outcome: "invalid", orderCode: null };
  }

  if (status === 429) {
    return { status: "tooManyRequests" };
  }

  return { status: "failed" };
}

/** Posts the VNPay return query string (without "?") to verify and record the payment result. */
export async function submitVnPayReturn(
  rawQuery: string,
  signal?: AbortSignal,
): Promise<VnPayReturnResult> {
  const query = normalizeVnPayReturnQuery(rawQuery);
  if (!query || query.length > MAX_VNPAY_RETURN_QUERY_LENGTH) {
    return { status: "ok", outcome: "invalid", orderCode: null };
  }

  try {
    const response = await fetch("/api/payments/vnpay/return", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query }),
      signal,
    });

    let body: unknown = null;
    try {
      const text = await response.text();
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }

    return parseVnPayReturnResponse(response.status, body);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    return { status: "failed" };
  }
}
