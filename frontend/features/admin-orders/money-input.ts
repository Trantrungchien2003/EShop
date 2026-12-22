import { formatPrice, type Currency } from "@/lib/format-price";

export const MAX_MONEY_AMOUNT = 100_000_000_000;

export type MoneyParseResult =
  { ok: true; value: number } | { ok: false; error: string };

const VND_PLAIN_PATTERN = /^\d+$/;
const VND_DOT_GROUP_PATTERN = /^\d{1,3}(?:\.\d{3})+$/;
const VND_COMMA_GROUP_PATTERN = /^\d{1,3}(?:,\d{3})+$/;
const VND_SPACE_GROUP_PATTERN = /^\d{1,3}(?:\s\d{3})+$/;

/**
 * Parses a staff-entered money string.
 * - VND: whole numbers only; accepts plain digits or valid thousands-grouped numbers (30.000, 30,000, 30 000).
 * - USD: up to 2 decimal places using "." as the decimal separator (commas as thousands separators are ignored).
 */
export function parseMoneyInput(
  raw: string,
  currency: Currency,
  options?: { allowZero?: boolean },
): MoneyParseResult {
  const allowZero = options?.allowZero ?? false;
  const trimmed = raw.trim();

  if (!trimmed) {
    return { ok: false, error: "Vui lòng nhập số tiền." };
  }

  if (trimmed.startsWith("-")) {
    return {
      ok: false,
      error: allowZero ? "Số tiền không được âm." : "Số tiền phải lớn hơn 0.",
    };
  }

  if (currency === "VND") {
    const isValidVnd =
      VND_PLAIN_PATTERN.test(trimmed) ||
      VND_DOT_GROUP_PATTERN.test(trimmed) ||
      VND_COMMA_GROUP_PATTERN.test(trimmed) ||
      VND_SPACE_GROUP_PATTERN.test(trimmed);

    if (!isValidVnd) {
      return {
        ok: false,
        error: "Số tiền VND phải là số nguyên (không có số thập phân).",
      };
    }

    const compact = trimmed.replace(/[\s.,]/g, "");
    const value = Number(compact);
    if (!Number.isSafeInteger(value) || value > MAX_MONEY_AMOUNT) {
      return { ok: false, error: "Số tiền quá lớn." };
    }
    if (!allowZero && value <= 0) {
      return { ok: false, error: "Số tiền phải lớn hơn 0." };
    }
    return { ok: true, value };
  }

  const withoutSpaces = trimmed.replace(/\s+/g, "");
  // Reject European-style decimal comma like "12,50" instead of silently misreading it as 1250.
  if (/,\d{1,2}$/.test(withoutSpaces)) {
    return {
      ok: false,
      error: "Dùng dấu chấm (.) cho phần xu của USD, ví dụ 12.50.",
    };
  }

  const normalized = withoutSpaces.replace(/,/g, "");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
    return {
      ok: false,
      error: "Số tiền USD tối đa 2 chữ số thập phân, ví dụ 12.50.",
    };
  }

  const value = Number(normalized);
  if (!Number.isFinite(value) || value > MAX_MONEY_AMOUNT) {
    return { ok: false, error: "Số tiền quá lớn." };
  }
  if (!allowZero && value <= 0) {
    return { ok: false, error: "Số tiền phải lớn hơn 0." };
  }

  return { ok: true, value: Math.round(value * 100) / 100 };
}

/** Formats a valid money input for live staff preview, or returns null when the input is incomplete/invalid. */
export function formatMoneyPreview(
  raw: string,
  currency: Currency,
  options?: { allowZero?: boolean },
): string | null {
  const parsed = parseMoneyInput(raw, currency, options);
  if (!parsed.ok) return null;
  return formatPrice(parsed.value, currency);
}

/** Formats an initial numeric value into a clean editable string for an input field. */
export function formatMoneyForInput(
  amount: number | null | undefined,
  currency: Currency,
): string {
  if (amount == null || !Number.isFinite(amount)) return "";
  if (currency === "VND") {
    return new Intl.NumberFormat("vi-VN", {
      maximumFractionDigits: 0,
    }).format(Math.round(amount));
  }
  return amount.toFixed(2);
}
