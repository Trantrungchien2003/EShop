import type { AdminChatHandoffReason } from "./types";

export const HANDOFF_REASON_LABELS: Record<AdminChatHandoffReason, string> = {
  quote: "Báo giá",
  discount: "Chiết khấu",
  bulkOrder: "Đơn số lượng lớn",
  international: "Giao nước ngoài",
  complaint: "Khiếu nại",
  technical: "Kỹ thuật",
  other: "Khác",
};

/** Returns the Vietnamese label for a handoff reason, or "—" when none. */
export function getHandoffReasonLabel(reason: string | null): string {
  if (!reason) return "—";
  const trimmed = reason.trim();
  if (!trimmed) return "—";
  return HANDOFF_REASON_LABELS[trimmed as AdminChatHandoffReason] ?? trimmed;
}

export function getChatLanguageLabel(language: string): string {
  const normalized = language.trim().toLowerCase();
  if (normalized === "vi") return "Tiếng Việt";
  if (normalized === "en") return "Tiếng Anh";
  return language;
}

export function getChatCurrencyLabel(currency: string): string {
  const normalized = currency.trim().toLowerCase();
  if (normalized === "vnd") return "VND";
  if (normalized === "usd") return "USD";
  return currency.toUpperCase();
}
