import type { CatalogProduct } from "@/lib/catalog/types";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

export type ChatHandoffReason =
  | "quote"
  | "discount"
  | "bulkOrder"
  | "international"
  | "complaint"
  | "technical"
  | "repair"
  | "other";

export type ChatHandoff = {
  reason: ChatHandoffReason;
  summary: string;
};

export type ChatMessageRole = "user" | "assistant";

export type ChatMessage = {
  id: string;
  role: ChatMessageRole;
  content: string;
  products?: CatalogProduct[];
  handoff?: ChatHandoff | null;
};

export type ChatStatus = {
  available: boolean;
  maxMessages: number;
};

export type ChatReply = {
  sessionId: string;
  reply: string;
  products: CatalogProduct[];
  handoff: ChatHandoff | null;
  remainingMessages: number;
};

export type ChatWidgetLabels = Dictionary["chat"] & {
  quoteOnly: string;
  originalPrice: string;
  outOfStock: string;
};
