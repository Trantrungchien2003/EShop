export type Currency = "VND" | "USD";

/** How the API writes a currency in JSON (enums are camelCase text). */
export type ApiCurrency = "vnd" | "usd";

export function fromApiCurrency(currency: ApiCurrency): Currency {
  return currency === "usd" ? "USD" : "VND";
}

const FORMATTERS: Record<Currency, Intl.NumberFormat> = {
  VND: new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }),
  USD: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }),
};

/** 1290000 becomes "1.290.000 ₫" and 52.5 becomes "$52.50". Never converts between currencies. */
export function formatPrice(amount: number, currency: Currency): string {
  return FORMATTERS[currency].format(amount);
}
