import type { RawSearchParams } from "@/lib/catalog/search-query";
import {
  isValidEmail,
  isValidInternationalPhone,
  isValidVietnamPhone,
} from "@/lib/contact-validation";
import type { Locale } from "@/lib/i18n/locales";
import {
  generateRequestId,
  resolveRequestId,
  type RequestIdState,
} from "@/lib/request-id";
import {
  isValidSerialNumber,
  normalizeSerialNumber,
} from "@/lib/serial-numbers";

export const MAX_PRODUCT_TEXT_LENGTH = 200;
export const MAX_PROBLEM_LENGTH = 2000;
export const MAX_CUSTOMER_NAME_LENGTH = 100;

export type RepairFormValues = {
  serialNumber: string;
  productText: string;
  problem: string;
  customerName: string;
  phone: string;
  email: string;
  hasConsented: boolean;
  website: string;
};

export type RepairFieldName =
  | "serialNumber"
  | "productText"
  | "problem"
  | "customerName"
  | "phone"
  | "email"
  | "hasConsented";

export const REPAIR_FIELD_ORDER: readonly RepairFieldName[] = [
  "serialNumber",
  "productText",
  "problem",
  "customerName",
  "phone",
  "email",
  "hasConsented",
];

export type RepairValidationErrorCode =
  | "serialOrProductRequired"
  | "serialInvalid"
  | "productTextTooLong"
  | "problemRequired"
  | "problemTooLong"
  | "customerNameRequired"
  | "customerNameTooLong"
  | "phoneRequired"
  | "phoneInvalid"
  | "emailInvalid"
  | "consentRequired";

export type RepairFieldErrorCodes = Partial<
  Record<RepairFieldName, RepairValidationErrorCode>
>;

export type RepairFieldErrors = Partial<Record<RepairFieldName, string>>;

export type RepairSubmitPayloadWithoutRequestId = {
  language: Locale;
  serialNumber: string | null;
  productText: string | null;
  problem: string;
  customerName: string;
  phone: string;
  email: string | null;
  hasConsented: true;
  chatSessionId: string | null;
  website: string;
};

export type RepairSubmitPayload = RepairSubmitPayloadWithoutRequestId & {
  requestId: string;
};

export type SubmitRepairResult =
  | { status: "submitted"; code: string | null }
  | { status: "invalid"; errors: Record<string, string[]> }
  | { status: "tooManyRequests" }
  | { status: "failed" };

/** Returns true when `?from=chat` is supplied (handoff from the AI assistant). */
export function isFromChatParam(params: RawSearchParams): boolean {
  const value = params.from;
  return typeof value === "string" && value.trim() === "chat";
}

/** Validates repair request form values using the same rules as POST /api/repairs. */
export function validateRepairForm(
  values: RepairFormValues,
): RepairFieldErrorCodes {
  const errors: RepairFieldErrorCodes = {};

  const trimmedSerial = values.serialNumber.trim();
  const trimmedProductText = values.productText.trim();

  if (trimmedSerial) {
    if (!isValidSerialNumber(trimmedSerial)) {
      errors.serialNumber = "serialInvalid";
    }
  } else if (!trimmedProductText) {
    errors.serialNumber = "serialOrProductRequired";
  }

  if (trimmedProductText.length > MAX_PRODUCT_TEXT_LENGTH) {
    errors.productText = "productTextTooLong";
  }

  const trimmedProblem = values.problem.trim();
  if (!trimmedProblem) {
    errors.problem = "problemRequired";
  } else if (trimmedProblem.length > MAX_PROBLEM_LENGTH) {
    errors.problem = "problemTooLong";
  }

  const trimmedName = values.customerName.trim();
  if (!trimmedName) {
    errors.customerName = "customerNameRequired";
  } else if (trimmedName.length > MAX_CUSTOMER_NAME_LENGTH) {
    errors.customerName = "customerNameTooLong";
  }

  const trimmedPhone = values.phone.trim();
  if (!trimmedPhone) {
    errors.phone = "phoneRequired";
  } else if (
    !isValidVietnamPhone(trimmedPhone) &&
    !isValidInternationalPhone(trimmedPhone)
  ) {
    errors.phone = "phoneInvalid";
  }

  const trimmedEmail = values.email.trim();
  if (trimmedEmail && !isValidEmail(trimmedEmail)) {
    errors.email = "emailInvalid";
  }

  if (!values.hasConsented) {
    errors.hasConsented = "consentRequired";
  }

  return errors;
}

export function buildRepairSubmitPayload(
  values: RepairFormValues,
  options: { locale: Locale; chatSessionId?: string | null },
): RepairSubmitPayloadWithoutRequestId {
  const normalizedSerial = normalizeSerialNumber(values.serialNumber);
  const trimmedProductText = values.productText.trim();
  const trimmedEmail = values.email.trim();

  return {
    language: options.locale,
    serialNumber: normalizedSerial || null,
    productText: trimmedProductText || null,
    problem: values.problem.trim(),
    customerName: values.customerName.trim(),
    phone: values.phone.trim(),
    email: trimmedEmail || null,
    hasConsented: true,
    chatSessionId: options.chatSessionId ?? null,
    website: values.website,
  };
}

/**
 * Reuses the previous requestId when the exact same repair payload is submitted again
 * (e.g. network retry or double click), and mints a fresh id whenever anything changed.
 */
export function resolveRepairRequestId(
  previous: RequestIdState | null,
  payload: RepairSubmitPayloadWithoutRequestId,
  createId: () => string = generateRequestId,
): RequestIdState {
  const payloadKey = JSON.stringify({
    language: payload.language,
    serialNumber: payload.serialNumber,
    productText: payload.productText,
    problem: payload.problem,
    customerName: payload.customerName,
    phone: payload.phone,
    email: payload.email,
    hasConsented: payload.hasConsented,
    chatSessionId: payload.chatSessionId,
    website: payload.website,
  });

  return resolveRequestId(previous, payloadKey, createId);
}

function normalizeFieldKey(rawKey: string): string {
  if (!rawKey) return rawKey;
  return rawKey[0].toLowerCase() + rawKey.slice(1);
}

/** Maps a 400 Problem Details errors dictionary from POST /api/repairs to client error codes. */
export function mapServerRepairErrors(
  rawErrors: Record<string, string[]>,
  options: { hasSerial: boolean },
): RepairFieldErrorCodes {
  const fieldErrors: RepairFieldErrorCodes = {};

  for (const rawKey of Object.keys(rawErrors)) {
    const field = normalizeFieldKey(rawKey);
    switch (field) {
      case "serialNumber":
        fieldErrors.serialNumber = options.hasSerial
          ? "serialInvalid"
          : "serialOrProductRequired";
        break;
      case "productText":
        fieldErrors.productText = "productTextTooLong";
        break;
      case "problem":
        fieldErrors.problem = "problemRequired";
        break;
      case "customerName":
        fieldErrors.customerName = "customerNameRequired";
        break;
      case "phone":
        fieldErrors.phone = "phoneInvalid";
        break;
      case "email":
        fieldErrors.email = "emailInvalid";
        break;
      case "hasConsented":
        fieldErrors.hasConsented = "consentRequired";
        break;
      default:
        break;
    }
  }

  return fieldErrors;
}

/** Parses the HTTP status and JSON body returned by POST /api/repairs. */
export function parseSubmitRepairResponse(
  status: number,
  body: unknown,
): SubmitRepairResult {
  if (status === 204) {
    return { status: "submitted", code: null };
  }

  if (status === 201 || status === 200) {
    const record =
      typeof body === "object" && body !== null && !Array.isArray(body)
        ? (body as Record<string, unknown>)
        : null;
    if (
      record &&
      typeof record.code === "string" &&
      record.code.trim().length > 0
    ) {
      return { status: "submitted", code: record.code.trim() };
    }
    return { status: "failed" };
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

/** Submits a repair request to POST /api/repairs from the browser. */
export async function submitRepair(
  payload: RepairSubmitPayload,
): Promise<SubmitRepairResult> {
  try {
    const response = await fetch("/api/repairs", {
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

    return parseSubmitRepairResponse(response.status, body);
  } catch {
    return { status: "failed" };
  }
}
