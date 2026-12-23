import type { CatalogProduct } from "@/lib/catalog/types";

import type {
  ChatHandoff,
  ChatHandoffReason,
  ChatMessage,
  ChatReply,
} from "./types";

export const CHAT_STORAGE_KEY = "eshop.chat";
export const MAX_STORED_CHAT_MESSAGES = 60;
const MAX_SUMMARY_USER_MESSAGES = 5;
const DEFAULT_MAX_SUMMARY_LENGTH = 1000;

export type StoredChatState = {
  sessionId: string | null;
  messages: ChatMessage[];
  remainingMessages: number | null;
  messageLimitReached: boolean;
};

export type ApplyChatReplyResult = {
  state: StoredChatState;
  restarted: boolean;
};

export type ChatStorageLike = Pick<
  Storage,
  "getItem" | "setItem" | "removeItem"
>;

export const EMPTY_CHAT_STATE: StoredChatState = {
  sessionId: null,
  messages: [],
  remainingMessages: null,
  messageLimitReached: false,
};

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

function getDefaultSessionStorage(): ChatStorageLike | null {
  try {
    if (typeof window === "undefined") return null;
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function resolveStorage(
  storage?: ChatStorageLike | null,
): ChatStorageLike | null {
  return storage === undefined ? getDefaultSessionStorage() : storage;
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

function parseStoredHandoff(value: unknown): ChatHandoff | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (!isHandoffReason(record.reason) || typeof record.summary !== "string") {
    return null;
  }
  return { reason: record.reason, summary: record.summary };
}

function parseStoredMessage(
  value: unknown,
  fallbackIndex: number,
): ChatMessage | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (record.role !== "user" && record.role !== "assistant") {
    return null;
  }
  if (typeof record.content !== "string") {
    return null;
  }

  const id =
    typeof record.id === "string" && record.id.trim().length > 0
      ? record.id
      : `msg-${fallbackIndex}`;

  const message: ChatMessage = {
    id,
    role: record.role,
    content: record.content,
  };

  if (Array.isArray(record.products)) {
    const products = record.products.filter(isCatalogProduct);
    if (products.length > 0) {
      message.products = products;
    }
  }

  const handoff = parseStoredHandoff(record.handoff);
  if (handoff) {
    message.handoff = handoff;
  }

  return message;
}

/** Keeps only the newest 60 messages to stay well within sessionStorage limits. */
export function trimChatMessages(
  messages: readonly ChatMessage[],
): ChatMessage[] {
  if (messages.length <= MAX_STORED_CHAT_MESSAGES) {
    return [...messages];
  }
  return messages.slice(-MAX_STORED_CHAT_MESSAGES);
}

/**
 * Builds the next stored chat state after a successful reply. When the server
 * assigns a new session id for an existing conversation (for example after the
 * old one expired), drops the previous messages and reports `restarted: true`.
 */
export function applyChatReply(
  previous: StoredChatState,
  userMessage: ChatMessage,
  assistantMessage: ChatMessage,
  reply: Pick<ChatReply, "sessionId" | "remainingMessages">,
): ApplyChatReplyResult {
  const restarted =
    previous.sessionId !== null && previous.sessionId !== reply.sessionId;
  const messages = restarted
    ? [userMessage, assistantMessage]
    : trimChatMessages([...previous.messages, userMessage, assistantMessage]);

  return {
    state: {
      sessionId: reply.sessionId,
      messages,
      remainingMessages: reply.remainingMessages,
      messageLimitReached: reply.remainingMessages === 0,
    },
    restarted,
  };
}

/** Reads the saved chat session from sessionStorage, ignoring broken or invalid entries. */
export function readChatState(
  storage?: ChatStorageLike | null,
): StoredChatState {
  const target = resolveStorage(storage);
  if (!target) return { ...EMPTY_CHAT_STATE, messages: [] };

  let raw: string | null;
  try {
    raw = target.getItem(CHAT_STORAGE_KEY);
  } catch {
    return { ...EMPTY_CHAT_STATE, messages: [] };
  }

  if (!raw) return { ...EMPTY_CHAT_STATE, messages: [] };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ...EMPTY_CHAT_STATE, messages: [] };
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return { ...EMPTY_CHAT_STATE, messages: [] };
  }

  const record = parsed as Record<string, unknown>;
  const sessionId =
    typeof record.sessionId === "string" && record.sessionId.trim().length > 0
      ? record.sessionId.trim()
      : null;

  const rawMessages = Array.isArray(record.messages) ? record.messages : [];
  const messages: ChatMessage[] = [];
  rawMessages.forEach((entry, index) => {
    const parsedMessage = parseStoredMessage(entry, index);
    if (parsedMessage) {
      messages.push(parsedMessage);
    }
  });

  const remainingMessages =
    typeof record.remainingMessages === "number" &&
    Number.isInteger(record.remainingMessages) &&
    record.remainingMessages >= 0
      ? record.remainingMessages
      : null;

  const messageLimitReached = record.messageLimitReached === true;

  return {
    sessionId,
    messages: trimChatMessages(messages),
    remainingMessages,
    messageLimitReached,
  };
}

/** Saves the chat session (at most 60 messages) to sessionStorage under `eshop.chat`. */
export function writeChatState(
  state: StoredChatState,
  storage?: ChatStorageLike | null,
): boolean {
  const target = resolveStorage(storage);
  if (!target) return false;

  const payload: StoredChatState = {
    sessionId: state.sessionId,
    messages: trimChatMessages(state.messages),
    remainingMessages: state.remainingMessages,
    messageLimitReached: state.messageLimitReached,
  };

  try {
    target.setItem(CHAT_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

/** Clears the saved chat session from sessionStorage. */
export function clearChatState(storage?: ChatStorageLike | null): void {
  const target = resolveStorage(storage);
  if (!target) return;

  try {
    target.removeItem(CHAT_STORAGE_KEY);
  } catch {
    // Ignore storage errors when clearing.
  }
}

/**
 * Builds a concise summary from the customer's recent messages for the "Talk to staff"
 * button, capped at 1,000 characters and prioritizing the most recent messages.
 */
export function buildStaffHandoffSummary(
  messages: readonly ChatMessage[],
  maxLength = DEFAULT_MAX_SUMMARY_LENGTH,
): string {
  const userTexts = messages
    .filter((message) => message.role === "user")
    .map((message) => message.content.trim())
    .filter((content) => content.length > 0);

  if (userTexts.length === 0) return "";

  const recent = userTexts.slice(-MAX_SUMMARY_USER_MESSAGES);
  const selected: string[] = [];
  let totalLength = 0;

  for (let index = recent.length - 1; index >= 0; index -= 1) {
    const entry = recent[index];
    const separatorLength = selected.length > 0 ? 1 : 0;
    if (totalLength + separatorLength + entry.length <= maxLength) {
      selected.unshift(entry);
      totalLength += separatorLength + entry.length;
    } else if (selected.length === 0) {
      selected.unshift(entry.slice(0, maxLength).trimEnd());
      break;
    } else {
      break;
    }
  }

  return selected.join("\n");
}
