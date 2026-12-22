import type { ApiCurrency } from "@/lib/format-price";

export type AdminChatHandoffReason =
  | "quote"
  | "discount"
  | "bulkOrder"
  | "international"
  | "complaint"
  | "technical"
  | "other";

export type AdminChatSummary = {
  number: number;
  language: string;
  currency: ApiCurrency | (string & {});
  userMessageCount: number;
  handoffReason: AdminChatHandoffReason | null;
  firstMessage: string | null;
  leadId: number | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminChatPage = {
  items: AdminChatSummary[];
  totalCount: number;
  page: number;
  pageSize: number;
};

export type AdminChatMessageRole = "user" | "assistant";

export type AdminChatMessage = {
  role: AdminChatMessageRole;
  content: string;
  createdAt: string;
};

export type AdminChatDetail = {
  number: number;
  language: string;
  currency: ApiCurrency | (string & {});
  handoffReason: AdminChatHandoffReason | null;
  handoffSummary: string | null;
  leadIds: number[];
  createdAt: string;
  messages: AdminChatMessage[];
};
