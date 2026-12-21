import type { CartSummary } from "@/lib/cart/cart-summary";
import type { Locale } from "@/lib/i18n/locales";
import type { OrderTracking, PaymentMethod } from "@/lib/orders/types";
import { isValidVietnamPhone } from "@/lib/orders/vietnam-phone";

export type CheckoutFormValues = {
  customerName: string;
  phone: string;
  email: string;
  province: string;
  address: string;
  note: string;
  paymentMethod: PaymentMethod;
  hasConsented: boolean;
};

export type CheckoutFieldName =
  | "customerName"
  | "phone"
  | "email"
  | "province"
  | "address"
  | "note"
  | "paymentMethod"
  | "hasConsented";

export type CheckoutValidationErrorCode =
  | "customerNameRequired"
  | "phoneRequired"
  | "phoneInvalid"
  | "emailInvalid"
  | "provinceRequired"
  | "addressRequired"
  | "paymentMethodInvalid"
  | "consentRequired";

export type CheckoutFieldErrorCodes = Partial<
  Record<CheckoutFieldName, CheckoutValidationErrorCode>
>;

export type CheckoutFieldErrors = Partial<Record<CheckoutFieldName, string>>;

export type OrderSubmitItem = {
  productId: number;
  quantity: number;
};

export type OrderSubmitPayloadWithoutRequestId = {
  language: Locale;
  customerName: string;
  phone: string;
  email: string | null;
  countryCode: "VN";
  province: string;
  address: string;
  note: string | null;
  paymentMethod: PaymentMethod;
  hasConsented: true;
  items: OrderSubmitItem[];
  expectedTotal: number;
};

export type OrderSubmitPayload = OrderSubmitPayloadWithoutRequestId & {
  requestId: string;
};

export type RequestIdState = {
  payloadKey: string;
  requestId: string;
};

export type PlaceOrderResult =
  | { status: "created"; order: OrderTracking }
  | { status: "invalid"; errors: Record<string, string[]> }
  | { status: "priceChanged"; cart: CartSummary }
  | { status: "itemsUnavailable"; cart: CartSummary | null }
  | { status: "tooManyRequests" }
  | { status: "failed" };

export const CHECKOUT_FIELD_ORDER: readonly CheckoutFieldName[] = [
  "customerName",
  "phone",
  "email",
  "province",
  "address",
  "note",
  "paymentMethod",
  "hasConsented",
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type CryptoLike = Partial<Pick<Crypto, "randomUUID" | "getRandomValues">>;

/**
 * Generates an RFC 4122 v4 UUID using crypto.randomUUID when available,
 * falling back to crypto.getRandomValues for plain HTTP origins.
 */
export function generateRequestId(cryptoSource?: CryptoLike | null): string {
  const target =
    cryptoSource === undefined
      ? (globalThis.crypto as CryptoLike | undefined)
      : cryptoSource;

  if (target && typeof target.randomUUID === "function") {
    return target.randomUUID();
  }

  const bytes = new Uint8Array(16);
  if (target && typeof target.getRandomValues === "function") {
    target.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }

  // Set RFC 4122 version 4 and variant 1 bits.
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (value) => value.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10, 16).join("")}`;
}

/**
 * Reuses the previous requestId when the exact same order payload is submitted again
 * (e.g. network retry or double click), and mints a fresh id whenever anything changed.
 */
export function resolveRequestId(
  previous: RequestIdState | null,
  payload: OrderSubmitPayloadWithoutRequestId,
  createId: () => string = generateRequestId,
): RequestIdState {
  const payloadKey = JSON.stringify({
    language: payload.language,
    customerName: payload.customerName,
    phone: payload.phone,
    email: payload.email,
    countryCode: payload.countryCode,
    province: payload.province,
    address: payload.address,
    note: payload.note,
    paymentMethod: payload.paymentMethod,
    hasConsented: payload.hasConsented,
    items: payload.items.map(({ productId, quantity }) => ({
      productId,
      quantity,
    })),
    expectedTotal: payload.expectedTotal,
  });

  if (previous && previous.payloadKey === payloadKey) {
    return previous;
  }

  return { payloadKey, requestId: createId() };
}

export function buildOrderSubmitPayload(
  values: CheckoutFormValues,
  locale: Locale,
  summary: CartSummary,
  acceptsBankTransfer: boolean,
): OrderSubmitPayloadWithoutRequestId {
  const email = values.email.trim();
  const note = values.note.trim();

  return {
    language: locale,
    customerName: values.customerName.trim(),
    phone: values.phone.trim(),
    email: email.length > 0 ? email : null,
    countryCode: "VN",
    province: values.province.trim(),
    address: values.address.trim(),
    note: note.length > 0 ? note : null,
    paymentMethod: acceptsBankTransfer
      ? values.paymentMethod
      : "cashOnDelivery",
    hasConsented: true,
    items: summary.items.map(({ productId, quantity }) => ({
      productId,
      quantity,
    })),
    expectedTotal: summary.total,
  };
}

/** Validates checkout form fields in the browser using the same rules as the API. */
export function validateCheckoutForm(
  values: CheckoutFormValues,
  acceptsBankTransfer: boolean,
): CheckoutFieldErrorCodes {
  const errors: CheckoutFieldErrorCodes = {};

  if (!values.customerName.trim()) {
    errors.customerName = "customerNameRequired";
  }

  const trimmedPhone = values.phone.trim();
  if (!trimmedPhone) {
    errors.phone = "phoneRequired";
  } else if (!isValidVietnamPhone(trimmedPhone)) {
    errors.phone = "phoneInvalid";
  }

  const trimmedEmail = values.email.trim();
  if (trimmedEmail && !EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = "emailInvalid";
  }

  if (!values.province.trim()) {
    errors.province = "provinceRequired";
  }

  if (!values.address.trim()) {
    errors.address = "addressRequired";
  }

  if (
    values.paymentMethod !== "cashOnDelivery" &&
    (!acceptsBankTransfer || values.paymentMethod !== "bankTransfer")
  ) {
    errors.paymentMethod = "paymentMethodInvalid";
  }

  if (!values.hasConsented) {
    errors.hasConsented = "consentRequired";
  }

  return errors;
}

function normalizeFieldKey(rawKey: string): string {
  if (!rawKey) return rawKey;
  return rawKey[0].toLowerCase() + rawKey.slice(1);
}

const SERVER_ERROR_CODES: Partial<
  Record<CheckoutFieldName, CheckoutValidationErrorCode>
> = {
  customerName: "customerNameRequired",
  phone: "phoneInvalid",
  email: "emailInvalid",
  province: "provinceRequired",
  address: "addressRequired",
  paymentMethod: "paymentMethodInvalid",
  hasConsented: "consentRequired",
};

/** Finds the fields a 400 answer names. Its messages are for developers, so customers never see them. */
export function mapServerCheckoutErrors(
  rawErrors: Record<string, string[]>,
): CheckoutFieldErrorCodes {
  const errors: CheckoutFieldErrorCodes = {};
  for (const rawKey of Object.keys(rawErrors)) {
    const field = normalizeFieldKey(rawKey) as CheckoutFieldName;
    const code = SERVER_ERROR_CODES[field];
    if (code) errors[field] = code;
  }
  return errors;
}

function isCartSummary(value: unknown): value is CartSummary {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    (record.currency === "vnd" || record.currency === "usd") &&
    Array.isArray(record.items) &&
    typeof record.subtotal === "number" &&
    typeof record.savings === "number" &&
    typeof record.total === "number" &&
    typeof record.canCheckOut === "boolean"
  );
}

function isOrderTracking(value: unknown): value is OrderTracking {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.code === "string" &&
    typeof record.status === "string" &&
    Array.isArray(record.items)
  );
}

/** Parses the HTTP status and JSON body returned by POST /api/orders. */
export function parsePlaceOrderResponse(
  status: number,
  body: unknown,
): PlaceOrderResult {
  if ((status === 200 || status === 201) && isOrderTracking(body)) {
    return { status: "created", order: body };
  }

  if (status === 400) {
    const record =
      typeof body === "object" && body !== null
        ? (body as { errors?: Record<string, string[]> })
        : null;
    return { status: "invalid", errors: record?.errors ?? {} };
  }

  if (status === 409 && typeof body === "object" && body !== null) {
    const record = body as { reason?: unknown; cart?: unknown };
    const cart = isCartSummary(record.cart) ? record.cart : null;

    if (record.reason === "itemsUnavailable") {
      return { status: "itemsUnavailable", cart };
    }

    if (record.reason === "priceChanged" && cart) {
      if (!cart.canCheckOut) {
        return { status: "itemsUnavailable", cart };
      }
      return { status: "priceChanged", cart };
    }
  }

  if (status === 429) {
    return { status: "tooManyRequests" };
  }

  return { status: "failed" };
}

/** Submits an order to POST /api/orders from the browser. */
export async function placeOrder(
  payload: OrderSubmitPayload,
): Promise<PlaceOrderResult> {
  try {
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });

    let body: unknown = null;
    try {
      const text = await response.text();
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }

    return parsePlaceOrderResponse(response.status, body);
  } catch {
    return { status: "failed" };
  }
}
