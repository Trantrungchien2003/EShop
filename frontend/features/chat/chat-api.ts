import type { CatalogProduct } from "@/lib/catalog/types";
import type { ApiCurrency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";
import type { Region } from "@/lib/region/region";

import type {
  ChatHandoff,
  ChatHandoffReason,
  ChatReply,
  ChatStatus,
} from "./types";

export const MAX_CHAT_MESSAGE_LENGTH = 1000;
export const DEFAULT_MAX_CHAT_MESSAGES = 30;

export type SendChatParams = {
  sessionId: string | null;
  language: Locale;
  currency: ApiCurrency;
  message: string;
  signal?: AbortSignal;
};

export type SendChatResult =
  | { status: "ok"; data: ChatReply }
  | { status: "invalid"; errors: Record<string, string[]> }
  | { status: "messageLimit" }
  | { status: "rateLimited" }
  | { status: "unavailable" };

const VALID_HANDOFF_REASONS: readonly ChatHandoffReason[] = [
  "quote",
  "discount",
  "bulkOrder",
  "international",
  "complaint",
  "technical",
  "repair",
  "other",
];

function isHandoffReason(value: unknown): value is ChatHandoffReason {
  return (
    typeof value === "string" &&
    VALID_HANDOFF_REASONS.some((reason) => reason === value)
  );
}

function isCatalogProduct(value: unknown): value is CatalogProduct {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "number" &&
    typeof record.sku === "string" &&
    typeof record.name === "string" &&
    typeof record.slug === "string" &&
    typeof record.isQuoteOnly === "boolean"
  );
}

function parseHandoff(value: unknown): ChatHandoff | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (!isHandoffReason(record.reason) || typeof record.summary !== "string") {
    return null;
  }
  return { reason: record.reason, summary: record.summary };
}

/** Derives the API currency strictly from the delivery region, never the UI language. */
export function getChatApiCurrency(region: Region): ApiCurrency {
  return region === "international" ? "usd" : "vnd";
}

/** Parses GET /api/chat/status. Any non-200 or malformed response treats the assistant as off. */
export function parseChatStatusResponse(
  status: number,
  body: unknown,
): ChatStatus {
  if (status !== 200 || typeof body !== "object" || body === null) {
    return { available: false, maxMessages: DEFAULT_MAX_CHAT_MESSAGES };
  }
  const record = body as Record<string, unknown>;
  const available = record.available === true;
  const maxMessages =
    typeof record.maxMessages === "number" &&
    Number.isInteger(record.maxMessages) &&
    record.maxMessages > 0
      ? record.maxMessages
      : DEFAULT_MAX_CHAT_MESSAGES;
  return { available, maxMessages };
}

/** Fetches GET /api/chat/status in the browser. Fails closed to unavailable. */
export async function fetchChatStatus(
  signal?: AbortSignal,
): Promise<ChatStatus> {
  try {
    const response = await fetch("/api/chat/status", {
      cache: "no-store",
      signal,
    });
    if (!response.ok) {
      return { available: false, maxMessages: DEFAULT_MAX_CHAT_MESSAGES };
    }
    const body: unknown = await response.json().catch(() => null);
    return parseChatStatusResponse(response.status, body);
  } catch {
    return { available: false, maxMessages: DEFAULT_MAX_CHAT_MESSAGES };
  }
}

/** Parses the HTTP status and JSON body returned by POST /api/chat. */
export function parseSendChatResponse(
  status: number,
  body: unknown,
): SendChatResult {
  if (status === 200 && typeof body === "object" && body !== null) {
    const record = body as Record<string, unknown>;
    if (
      typeof record.sessionId === "string" &&
      record.sessionId.trim().length > 0 &&
      typeof record.reply === "string"
    ) {
      const products = Array.isArray(record.products)
        ? record.products.filter(isCatalogProduct)
        : [];
      const handoff = parseHandoff(record.handoff);
      const remainingMessages =
        typeof record.remainingMessages === "number" &&
        Number.isInteger(record.remainingMessages) &&
        record.remainingMessages >= 0
          ? record.remainingMessages
          : 0;

      return {
        status: "ok",
        data: {
          sessionId: record.sessionId,
          reply: record.reply,
          products,
          handoff,
          remainingMessages,
        },
      };
    }
    return { status: "unavailable" };
  }

  if (status === 400) {
    const record =
      typeof body === "object" && body !== null
        ? (body as { errors?: Record<string, string[]> })
        : null;
    return { status: "invalid", errors: record?.errors ?? {} };
  }

  if (status === 429) {
    const record =
      typeof body === "object" && body !== null
        ? (body as { reason?: unknown })
        : null;
    if (record?.reason === "messageLimit") {
      return { status: "messageLimit" };
    }
    return { status: "rateLimited" };
  }

  return { status: "unavailable" };
}

/** Sends a customer message to POST /api/chat from the browser. */
export async function sendChatMessage(
  params: SendChatParams,
): Promise<SendChatResult> {
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        sessionId: params.sessionId,
        language: params.language,
        currency: params.currency,
        message: params.message,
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

    return parseSendChatResponse(response.status, body);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    return { status: "unavailable" };
  }
}
