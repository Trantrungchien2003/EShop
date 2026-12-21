export type Currency = "VND" | "USD";

const FORMATTERS: Record<Currency, Intl.NumberFormat> = {
  VND: new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }),
  USD: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }),
};

/** 1290000 becomes "1.290.000 ₫" and 52.5 becomes "$52.50". Never converts between currencies. */
export function formatPrice(amount: number, currency: Currency): string {
  return FORMATTERS[currency].format(amount);
}
