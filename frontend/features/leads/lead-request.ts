import type { CartSummary } from "@/lib/cart/cart-summary";
import type { RawSearchParams } from "@/lib/catalog/search-query";
import {
  isValidEmail,
  isValidInternationalPhone,
  isValidVietnamPhone,
} from "@/lib/contact-validation";
import type { Locale } from "@/lib/i18n/locales";
import type { Region } from "@/lib/region/region";
import {
  generateRequestId,
  resolveRequestId,
  type RequestIdState,
} from "@/lib/request-id";

import { isValidInternationalCountryCode } from "./countries";
import type { LeadProductSummary, LeadSource } from "./types";

export const MAX_NAME_LENGTH = 100;
export const MAX_MESSAGE_LENGTH = 2000;
export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = 9999;

const MAX_INT_32 = 2147483647;
const POSITIVE_INTEGER_PATTERN = /^[1-9]\d*$/;

export type LeadFormValues = {
  name: string;
  phone: string;
  email: string;
  countryCode: string;
  quantity: string;
  message: string;
  hasConsented: boolean;
  website: string;
};

export type LeadFieldName =
  | "name"
  | "phone"
  | "email"
  | "countryCode"
  | "quantity"
  | "message"
  | "hasConsented";

export type LeadValidationErrorCode =
  | "nameRequired"
  | "nameTooLong"
  | "phoneRequired"
  | "phoneInvalid"
  | "internationalPhoneInvalid"
  | "emailRequired"
  | "emailInvalid"
  | "contactRequired"
  | "countryRequired"
  | "quantityInvalid"
  | "messageTooLong"
  | "consentRequired";

export type LeadFieldErrorCodes = Partial<
  Record<LeadFieldName, LeadValidationErrorCode>
>;

export type LeadFieldErrors = Partial<Record<LeadFieldName, string>>;

export type LeadSubmitPayloadWithoutRequestId = {
  language: Locale;
  source: LeadSource;
  chatSessionId: string | null;
  name: string;
  phone: string | null;
  email: string | null;
  countryCode: string;
  productId: number | null;
  quantity: number | null;
  message: string;
  hasConsented: true;
  website: string;
};

export type LeadSubmitPayload = LeadSubmitPayloadWithoutRequestId & {
  requestId: string;
};

export type SubmitLeadResult =
  | { status: "submitted" }
  | { status: "invalid"; errors: Record<string, string[]> }
  | { status: "tooManyRequests" }
  | { status: "failed" };

export function getLeadFieldOrder(region: Region): readonly LeadFieldName[] {
  return region === "international"
    ? [
        "name",
        "email",
        "phone",
        "countryCode",
        "quantity",
        "message",
        "hasConsented",
      ]
    : [
        "name",
        "phone",
        "email",
        "countryCode",
        "quantity",
        "message",
        "hasConsented",
      ];
}

/** Returns true when `?from=chat` is supplied (handoff from the AI assistant). */
export function isFromChatParam(params: RawSearchParams): boolean {
  const value = params.from;
  return typeof value === "string" && value.trim() === "chat";
}

/** Returns true when a non-empty `product` query parameter was supplied. */
export function hasQuoteProductParam(params: RawSearchParams): boolean {
  const value = params.product;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value))
    return value.some((entry) => entry.trim().length > 0);
  return false;
}

/** Parses `?product=<id>` into a positive 32-bit integer, or null if missing/invalid. */
export function parseQuoteProductId(params: RawSearchParams): number | null {
  const value = params.product;
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!POSITIVE_INTEGER_PATTERN.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > MAX_INT_32) {
    return null;
  }
  return parsed;
}

/** Extracts the visible product card from a single-item cart summary; null if unknown or hidden. */
export function extractQuoteProduct(
  summary: CartSummary | null,
  productId: number,
): LeadProductSummary | null {
  if (!summary) return null;
  const item = summary.items.find((entry) => entry.productId === productId);
  if (!item || item.status === "unavailable" || !item.product) {
    return null;
  }
  return {
    id: item.product.id,
    name: item.product.name,
    sku: item.product.sku,
    slug: item.product.slug,
    imageUrl: item.product.imageUrl,
  };
}

export function parseLeadQuantity(raw: string): number | null {
  const trimmed = raw.trim();
  if (!POSITIVE_INTEGER_PATTERN.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (
    !Number.isSafeInteger(parsed) ||
    parsed < MIN_QUANTITY ||
    parsed > MAX_QUANTITY
  ) {
    return null;
  }
  return parsed;
}

export type ValidateLeadOptions = {
  region: Region;
  source: LeadSource;
  hasProduct: boolean;
};

/** Validates lead form values in the browser using the same rules as POST /api/leads. */
export function validateLeadForm(
  values: LeadFormValues,
  options: ValidateLeadOptions,
): LeadFieldErrorCodes {
  const errors: LeadFieldErrorCodes = {};
  const isQuoteLike = options.source !== "consultationForm";
  const showSecondaryContact = isQuoteLike;

  const trimmedName = values.name.trim();
  if (!trimmedName) {
    errors.name = "nameRequired";
  } else if (trimmedName.length > MAX_NAME_LENGTH) {
    errors.name = "nameTooLong";
  }

  const trimmedPhone = values.phone.trim();
  const trimmedEmail = values.email.trim();

  if (options.region === "vn") {
    if (!trimmedPhone) {
      errors.phone = "phoneRequired";
    } else if (!isValidVietnamPhone(trimmedPhone)) {
      errors.phone = "phoneInvalid";
    }

    if (showSecondaryContact && trimmedEmail && !isValidEmail(trimmedEmail)) {
      errors.email = "emailInvalid";
    }
  } else {
    if (!trimmedEmail) {
      errors.email = "emailRequired";
    } else if (!isValidEmail(trimmedEmail)) {
      errors.email = "emailInvalid";
    }

    if (
      showSecondaryContact &&
      trimmedPhone &&
      !isValidInternationalPhone(trimmedPhone)
    ) {
      errors.phone = "internationalPhoneInvalid";
    }

    if (!isValidInternationalCountryCode(values.countryCode)) {
      errors.countryCode = "countryRequired";
    }
  }

  if (isQuoteLike && options.hasProduct) {
    if (parseLeadQuantity(values.quantity) === null) {
      errors.quantity = "quantityInvalid";
    }
  }

  if (values.message.trim().length > MAX_MESSAGE_LENGTH) {
    errors.message = "messageTooLong";
  }

  if (!values.hasConsented) {
    errors.hasConsented = "consentRequired";
  }

  return errors;
}

export type BuildLeadPayloadOptions = {
  locale: Locale;
  region: Region;
  source: LeadSource;
  chatSessionId?: string | null;
  productId: number | null;
};

export function buildLeadSubmitPayload(
  values: LeadFormValues,
  options: BuildLeadPayloadOptions,
): LeadSubmitPayloadWithoutRequestId {
  const isQuoteLike = options.source !== "consultationForm";
  const showSecondaryContact = isQuoteLike;
  const hasProduct = isQuoteLike && options.productId !== null;

  const trimmedPhone =
    options.region === "vn" || showSecondaryContact ? values.phone.trim() : "";
  const trimmedEmail =
    options.region === "international" || showSecondaryContact
      ? values.email.trim()
      : "";

  const countryCode =
    options.region === "vn" ? "VN" : values.countryCode.trim().toUpperCase();

  return {
    language: options.locale,
    source: options.source,
    chatSessionId:
      options.source === "chat" ? (options.chatSessionId ?? null) : null,
    name: values.name.trim(),
    phone: trimmedPhone.length > 0 ? trimmedPhone : null,
    email: trimmedEmail.length > 0 ? trimmedEmail : null,
    countryCode,
    productId: hasProduct ? options.productId : null,
    quantity: hasProduct ? parseLeadQuantity(values.quantity) : null,
    message: values.message.trim(),
    hasConsented: true,
    website: values.website,
  };
}

/**
 * Reuses the previous requestId when the exact same lead payload is submitted again
 * (e.g. network retry or double click), and mints a fresh id whenever anything changed.
 */
export function resolveLeadRequestId(
  previous: RequestIdState | null,
  payload: LeadSubmitPayloadWithoutRequestId,
  createId: () => string = generateRequestId,
): RequestIdState {
  const payloadKey = JSON.stringify({
    language: payload.language,
    source: payload.source,
    chatSessionId: payload.chatSessionId,
    name: payload.name,
    phone: payload.phone,
    email: payload.email,
    countryCode: payload.countryCode,
    productId: payload.productId,
    quantity: payload.quantity,
    message: payload.message,
    hasConsented: payload.hasConsented,
    website: payload.website,
  });

  return resolveRequestId(previous, payloadKey, createId);
}

function normalizeFieldKey(rawKey: string): string {
  if (!rawKey) return rawKey;
  return rawKey[0].toLowerCase() + rawKey.slice(1);
}

export type MapServerLeadErrorsOptions = {
  region: Region;
  hasEmail: boolean;
};

export type MappedServerLeadErrors = {
  fieldErrors: LeadFieldErrorCodes;
  productUnavailable: boolean;
};

/** Maps a 400 Problem Details errors dictionary to localized client error codes. */
export function mapServerLeadErrors(
  rawErrors: Record<string, string[]>,
  options: MapServerLeadErrorsOptions,
): MappedServerLeadErrors {
  const fieldErrors: LeadFieldErrorCodes = {};
  let productUnavailable = false;

  for (const [rawKey, messages] of Object.entries(rawErrors)) {
    const field = normalizeFieldKey(rawKey);
    const list = Array.isArray(messages) ? messages : [];

    switch (field) {
      case "name":
        fieldErrors.name = "nameRequired";
        break;
      case "phone": {
        const isContactRequired = list.some(
          (message) => message.toLowerCase() === "contactrequired",
        );
        if (isContactRequired) {
          if (options.region === "international" && !options.hasEmail) {
            fieldErrors.email = "emailRequired";
          } else {
            fieldErrors.phone = "contactRequired";
          }
        } else {
          fieldErrors.phone =
            options.region === "vn"
              ? "phoneInvalid"
              : "internationalPhoneInvalid";
        }
        break;
      }
      case "email":
        fieldErrors.email = "emailInvalid";
        break;
      case "countryCode":
        fieldErrors.countryCode = "countryRequired";
        break;
      case "quantity":
        fieldErrors.quantity = "quantityInvalid";
        break;
      case "message":
        fieldErrors.message = "messageTooLong";
        break;
      case "hasConsented":
        fieldErrors.hasConsented = "consentRequired";
        break;
      case "productId":
        productUnavailable = true;
        break;
      default:
        break;
    }
  }

  return { fieldErrors, productUnavailable };
}

/** Parses the HTTP status and JSON body returned by POST /api/leads. */
export function parseSubmitLeadResponse(
  status: number,
  body: unknown,
): SubmitLeadResult {
  if (status === 204 || status === 200 || status === 201) {
    return { status: "submitted" };
  }

  if (status === 400) {
    const record =
      typeof body === "object" && body !== null
        ? (body as { errors?: Record<string, string[]> })
        : null;
    return { status: "invalid", errors: record?.errors ?? {} };
  }

  if (status === 429) {
    return { status: "tooManyRequests" };
  }

  return { status: "failed" };
}

/** Submits a lead request to POST /api/leads from the browser. */
export async function submitLead(
  payload: LeadSubmitPayload,
): Promise<SubmitLeadResult> {
  try {
    const response = await fetch("/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });

    let body: unknown = null;
    if (response.status !== 204) {
      try {
        const text = await response.text();
        body = text ? JSON.parse(text) : null;
      } catch {
        body = null;
      }
    }

    return parseSubmitLeadResponse(response.status, body);
  } catch {
    return { status: "failed" };
  }
}
