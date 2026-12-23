import type {
  OrderCounts,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "./types";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: "Mới",
  confirmed: "Đã xác nhận",
  shipping: "Đang giao",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Chưa thanh toán",
  paid: "Đã thanh toán",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cashOnDelivery: "Thanh toán khi nhận hàng (COD)",
  bankTransfer: "Chuyển khoản ngân hàng",
  vnPay: "VNPay",
};

export const PAYMENT_METHOD_SHORT_LABELS: Record<PaymentMethod, string> = {
  cashOnDelivery: "COD",
  bankTransfer: "Chuyển khoản",
  vnPay: "VNPay",
};

const REGION_NAMES_VI = new Intl.DisplayNames(["vi"], { type: "region" });

export function getCountryLabel(countryCode: string): string {
  const normalized = countryCode.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalized)) return countryCode;
  try {
    return REGION_NAMES_VI.of(normalized) ?? normalized;
  } catch {
    return normalized;
  }
}

export function getLanguageLabel(language: string): string {
  const normalized = language.trim().toLowerCase();
  if (normalized === "vi") return "Tiếng Việt";
  if (normalized === "en") return "Tiếng Anh";
  return language;
}

export function getTotalOrderCount(counts: OrderCounts): number {
  return (
    counts.new +
    counts.confirmed +
    counts.shipping +
    counts.completed +
    counts.cancelled
  );
}

/** Builds a safe tel: href from a customer phone string. */
export function buildTelHref(phone: string): string {
  const cleaned = phone.trim().replace(/[^+\d]/g, "");
  return cleaned ? `tel:${cleaned}` : "#";
}

/** Joins address, province, and country into a single copyable delivery address. */
export function formatFullAddress(
  address: string,
  province: string | null,
  countryCode: string,
): string {
  const parts = [
    address.trim(),
    province?.trim() ?? "",
    getCountryLabel(countryCode),
  ].filter(Boolean);
  return parts.join(", ");
}

/** Formats an order item's snapshot warranty term in Vietnamese. */
export function formatOrderItemWarranty(warrantyMonths: number): string {
  if (warrantyMonths > 0) return `Bảo hành: ${warrantyMonths} tháng`;
  return "Không bảo hành";
}
