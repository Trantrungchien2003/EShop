import type {
  CartSummary,
  DiscountCodeError,
  DiscountCodeErrorReason,
} from "@/lib/cart/cart-summary";
import { isValidEmail, isValidVietnamPhone } from "@/lib/contact-validation";
import type { Locale } from "@/lib/i18n/locales";
import type { OrderTracking, PaymentMethod } from "@/lib/orders/types";
import {
  generateRequestId,
  resolveRequestId as resolveSharedRequestId,
  type RequestIdState,
} from "@/lib/request-id";

export { generateRequestId, type RequestIdState };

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
  | "paymentMethodUnavailable"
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
  discountCode?: string;
};

export type OrderSubmitPayload = OrderSubmitPayloadWithoutRequestId & {
  requestId: string;
};

export type PlaceOrderResult =
  | { status: "created"; order: OrderTracking }
  | { status: "signInRequired" }
  | { status: "emailNotConfirmed" }
  | { status: "invalid"; errors: Record<string, string[]> }
  | { status: "priceChanged"; cart: CartSummary }
  | {
      status: "discountCode";
      discountCodeError: DiscountCodeError;
      cart: CartSummary;
    }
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
    discountCode: payload.discountCode ?? null,
  });

  return resolveSharedRequestId(previous, payloadKey, createId);
}

export function isAllowedPaymentMethod(
  method: PaymentMethod,
  acceptsBankTransfer: boolean,
  acceptsVnPay = false,
): boolean {
  if (method === "cashOnDelivery") return true;
  if (method === "bankTransfer") return acceptsBankTransfer;
  if (method === "vnPay") return acceptsVnPay;
  return false;
}

export function buildOrderSubmitPayload(
  values: CheckoutFormValues,
  locale: Locale,
  summary: CartSummary,
  acceptsBankTransfer: boolean,
  acceptsVnPay = false,
): OrderSubmitPayloadWithoutRequestId {
  const email = values.email.trim();
  const note = values.note.trim();
  const paymentMethod: PaymentMethod = isAllowedPaymentMethod(
    values.paymentMethod,
    acceptsBankTransfer,
    acceptsVnPay,
  )
    ? values.paymentMethod
    : "cashOnDelivery";

  const appliedCode = summary.discountCode?.code.trim() || undefined;

  return {
    language: locale,
    customerName: values.customerName.trim(),
    phone: values.phone.trim(),
    email: email.length > 0 ? email : null,
    countryCode: "VN",
    province: values.province.trim(),
    address: values.address.trim(),
    note: note.length > 0 ? note : null,
    paymentMethod,
    hasConsented: true,
    items: summary.items.map(({ productId, quantity }) => ({
      productId,
      quantity,
    })),
    expectedTotal: summary.total,
    ...(appliedCode ? { discountCode: appliedCode } : {}),
  };
}

/** Validates checkout form fields in the browser using the same rules as the API. */
export function validateCheckoutForm(
  values: CheckoutFormValues,
  acceptsBankTransfer: boolean,
  acceptsVnPay = false,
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
  if (trimmedEmail && !isValidEmail(trimmedEmail)) {
    errors.email = "emailInvalid";
  }

  if (!values.province.trim()) {
    errors.province = "provinceRequired";
  }

  if (!values.address.trim()) {
    errors.address = "addressRequired";
  }

  if (
    !isAllowedPaymentMethod(
      values.paymentMethod,
      acceptsBankTransfer,
      acceptsVnPay,
    )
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
  for (const [rawKey, messages] of Object.entries(rawErrors)) {
    const field = normalizeFieldKey(rawKey) as CheckoutFieldName;
    if (field === "paymentMethod") {
      const list = Array.isArray(messages) ? messages : [];
      const isUnavailable = list.some(
        (message) => message.toLowerCase() === "unavailable",
      );
      errors.paymentMethod = isUnavailable
        ? "paymentMethodUnavailable"
        : "paymentMethodInvalid";
      continue;
    }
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

const DISCOUNT_CODE_ERROR_REASONS: ReadonlySet<string> = new Set<string>([
  "notFound",
  "notStarted",
  "ended",
  "usedUp",
  "belowMinimum",
  "notForCurrency",
  "notBetter",
]);

function isDiscountCodeError(value: unknown): value is DiscountCodeError {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.reason === "string" &&
    DISCOUNT_CODE_ERROR_REASONS.has(record.reason) &&
    (record.minimum === null ||
      record.minimum === undefined ||
      typeof record.minimum === "number")
  );
}

function normalizeDiscountCodeError(
  value: DiscountCodeError,
): DiscountCodeError {
  return {
    reason: value.reason as DiscountCodeErrorReason,
    minimum: typeof value.minimum === "number" ? value.minimum : null,
  };
}

/** Parses the HTTP status and JSON body returned by POST /api/orders. */
export function parsePlaceOrderResponse(
  status: number,
  body: unknown,
): PlaceOrderResult {
  if ((status === 200 || status === 201) && isOrderTracking(body)) {
    return { status: "created", order: body };
  }

  if (status === 401) {
    return { status: "signInRequired" };
  }

  if (status === 403) {
    const record =
      typeof body === "object" && body !== null
        ? (body as { reason?: unknown })
        : null;
    if (record?.reason === "emailNotConfirmed") {
      return { status: "emailNotConfirmed" };
    }
  }

  if (status === 400) {
    const record =
      typeof body === "object" && body !== null
        ? (body as { errors?: Record<string, string[]> })
        : null;
    return { status: "invalid", errors: record?.errors ?? {} };
  }

  if (status === 409 && typeof body === "object" && body !== null) {
    const record = body as {
      reason?: unknown;
      cart?: unknown;
      discountCodeError?: unknown;
    };
    const cart = isCartSummary(record.cart) ? record.cart : null;

    if (record.reason === "itemsUnavailable") {
      return { status: "itemsUnavailable", cart };
    }

    if (record.reason === "discountCode" && cart) {
      if (!cart.canCheckOut) {
        return { status: "itemsUnavailable", cart };
      }
      const rawError = isDiscountCodeError(record.discountCodeError)
        ? record.discountCodeError
        : isDiscountCodeError(cart.discountCodeError)
          ? cart.discountCodeError
          : { reason: "notFound" as const, minimum: null };
      return {
        status: "discountCode",
        discountCodeError: normalizeDiscountCodeError(rawError),
        cart,
      };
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
