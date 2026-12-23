import type { LeadCounts, LeadOrderStatus, LeadStatus } from "./types";

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: "Mới",
  contacted: "Đã liên hệ",
  converted: "Đã tạo đơn",
  closed: "Đã đóng",
};

export const LINKED_ORDER_STATUS_LABELS: Record<LeadOrderStatus, string> = {
  new: "Mới",
  confirmed: "Đã xác nhận",
  shipping: "Đang giao",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};

const SOURCE_LABELS: Record<string, string> = {
  quoteForm: "Yêu cầu báo giá",
  consultationForm: "Tư vấn",
  chat: "Trợ lý AI",
};

export function getLeadSourceLabel(source: string): string {
  return SOURCE_LABELS[source] ?? source;
}

export function getLanguageLabel(language: string): string {
  const normalized = language.trim().toLowerCase();
  if (normalized === "vi") return "Tiếng Việt";
  if (normalized === "en") return "Tiếng Anh";
  return language;
}

export function getTotalLeadCount(counts: LeadCounts): number {
  return counts.new + counts.contacted + counts.converted + counts.closed;
}

export type ContactLinks = {
  telHref: string | null;
  mailtoHref: string | null;
  zaloHref: string | null;
  whatsAppHref: string | null;
};

/**
 * Builds direct contact links from a lead's phone and email:
 * - tel: cleaned digits (keeping leading +)
 * - Zalo: https://zalo.me/<digits> for local numbers starting with "0"
 * - WhatsApp: https://wa.me/<digits> for international numbers starting with "+"
 * - mailto: when email is present
 */
export function buildContactLinks(
  phone: string | null,
  email: string | null,
): ContactLinks {
  const trimmedPhone = phone?.trim() ?? "";
  const digitsOnly = trimmedPhone.replace(/\D/g, "");
  const telDigits = trimmedPhone.replace(/[^+\d]/g, "");

  const telHref = digitsOnly.length > 0 ? `tel:${telDigits}` : null;
  const zaloHref =
    trimmedPhone.startsWith("0") && digitsOnly.length >= 6
      ? `https://zalo.me/${digitsOnly}`
      : null;
  const whatsAppHref =
    trimmedPhone.startsWith("+") && digitsOnly.length >= 6
      ? `https://wa.me/${digitsOnly}`
      : null;

  const trimmedEmail = email?.trim() ?? "";
  const mailtoHref = trimmedEmail ? `mailto:${trimmedEmail}` : null;

  return {
    telHref,
    mailtoHref,
    zaloHref,
    whatsAppHref,
  };
}
