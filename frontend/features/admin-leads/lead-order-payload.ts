import { formatPrice, type Currency } from "@/lib/format-price";

import { getCurrencyForCountry } from "./countries";
import type {
  CreateLeadOrderBody,
  CreateLeadOrderItem,
  CreateLeadOrderRequest,
  LeadPaymentMethod,
  OrderProduct,
} from "./types";

export const MAX_UNIT_PRICE = 100_000_000_000;
export const MIN_LINE_QUANTITY = 1;
export const MAX_LINE_QUANTITY = 99;

const VND_PLAIN_PATTERN = /^\d+$/;
const VND_DOT_GROUP_PATTERN = /^\d{1,3}(?:\.\d{3})+$/;
const VND_COMMA_GROUP_PATTERN = /^\d{1,3}(?:,\d{3})+$/;
const VND_SPACE_GROUP_PATTERN = /^\d{1,3}(?:\s\d{3})+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type UnitPriceParseResult =
  { ok: true; value: number } | { ok: false; error: string };

/**
 * Parses an agreed unit price entered by staff for a quote-only product.
 * Always requires a positive amount (> 0). VND must be a whole number; USD allows up to 2 decimals.
 */
export function parseUnitPriceInput(
  raw: string,
  currency: Currency,
): UnitPriceParseResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: "Vui lòng nhập giá thỏa thuận." };
  }
  if (trimmed.startsWith("-")) {
    return { ok: false, error: "Giá thỏa thuận phải lớn hơn 0." };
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
        error: "Giá VND phải là số nguyên dương (không có số thập phân).",
      };
    }

    const value = Number(trimmed.replace(/[\s.,]/g, ""));
    if (!Number.isSafeInteger(value) || value > MAX_UNIT_PRICE) {
      return { ok: false, error: "Giá thỏa thuận quá lớn." };
    }
    if (value <= 0) {
      return { ok: false, error: "Giá thỏa thuận phải lớn hơn 0." };
    }
    return { ok: true, value };
  }

  const withoutSpaces = trimmed.replace(/\s+/g, "");
  if (/,\d{1,2}$/.test(withoutSpaces)) {
    return {
      ok: false,
      error: "Dùng dấu chấm (.) cho phần xu của USD, ví dụ 125.50.",
    };
  }

  const normalized = withoutSpaces.replace(/,/g, "");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
    return {
      ok: false,
      error: "Giá USD tối đa 2 chữ số thập phân, ví dụ 125.50.",
    };
  }

  const value = Number(normalized);
  if (!Number.isFinite(value) || value > MAX_UNIT_PRICE) {
    return { ok: false, error: "Giá thỏa thuận quá lớn." };
  }
  if (value <= 0) {
    return { ok: false, error: "Giá thỏa thuận phải lớn hơn 0." };
  }

  return { ok: true, value: Math.round(value * 100) / 100 };
}

export function formatUnitPricePreview(
  raw: string,
  currency: Currency,
): string | null {
  const parsed = parseUnitPriceInput(raw, currency);
  if (!parsed.ok) return null;
  return formatPrice(parsed.value, currency);
}

/** Returns the active unit price for a fixed-price product (sale price if running, otherwise list price). */
export function getFixedProductUnitPrice(
  product: OrderProduct,
  currency: Currency,
): number | null {
  if (product.isQuoteOnly) return null;
  if (currency === "VND") {
    return product.salePriceVnd ?? product.priceVnd;
  }
  return product.salePriceUsd ?? product.priceUsd;
}

export type LeadOrderLineDraft = {
  lineId: string;
  product: OrderProduct | null;
  quantity: string;
  unitPriceInput: string;
};

export type LeadOrderDraft = {
  customerName: string;
  phone: string;
  email: string;
  countryCode: string;
  province: string;
  address: string;
  note: string;
  paymentMethod: LeadPaymentMethod;
  lines: LeadOrderLineDraft[];
};

export type LeadOrderLineErrors = {
  productId?: string;
  quantity?: string;
  unitPrice?: string;
};

export type LeadOrderFieldErrors = {
  customerName?: string;
  phone?: string;
  email?: string;
  countryCode?: string;
  province?: string;
  address?: string;
  note?: string;
  paymentMethod?: string;
  items?: string;
  lineErrors: Record<number, LeadOrderLineErrors>;
};

export type LeadOrderEstimate = {
  amount: number;
  currency: Currency;
  hasIncompleteLine: boolean;
};

export function parseLineQuantity(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  if (value < MIN_LINE_QUANTITY || value > MAX_LINE_QUANTITY) return null;
  return value;
}

/** Calculates an advisory subtotal shown as "Tạm tính"; the server always calculates the authoritative total. */
export function calculateLeadOrderEstimate(
  lines: readonly LeadOrderLineDraft[],
  currency: Currency,
): LeadOrderEstimate {
  let amount = 0;
  let hasIncompleteLine = false;

  for (const line of lines) {
    if (!line.product) {
      hasIncompleteLine = true;
      continue;
    }

    const quantity = parseLineQuantity(line.quantity);
    if (quantity === null) {
      hasIncompleteLine = true;
      continue;
    }

    if (line.product.isQuoteOnly) {
      const parsedPrice = parseUnitPriceInput(line.unitPriceInput, currency);
      if (!parsedPrice.ok) {
        hasIncompleteLine = true;
        continue;
      }
      amount += parsedPrice.value * quantity;
    } else {
      const fixedPrice = getFixedProductUnitPrice(line.product, currency);
      if (fixedPrice === null) {
        hasIncompleteLine = true;
        continue;
      }
      amount += fixedPrice * quantity;
    }
  }

  return {
    amount:
      currency === "USD" ? Math.round(amount * 100) / 100 : Math.round(amount),
    currency,
    hasIncompleteLine,
  };
}

export type BuildLeadOrderResult =
  | { ok: true; body: CreateLeadOrderBody }
  | { ok: false; errors: LeadOrderFieldErrors };

/**
 * Validates the staff draft and constructs the request body (without requestId) for POST /api/admin/leads/{id}/order.
 * Enforces that unitPrice is only sent for quote-only products and is null for fixed-price products.
 */
export function buildLeadOrderBody(
  draft: LeadOrderDraft,
  version: string,
): BuildLeadOrderResult {
  const errors: LeadOrderFieldErrors = { lineErrors: {} };
  const currency = getCurrencyForCountry(draft.countryCode);

  const customerName = draft.customerName.trim();
  if (!customerName) {
    errors.customerName = "Vui lòng nhập tên khách hàng.";
  }

  const phone = draft.phone.trim();
  if (!phone) {
    errors.phone = "Vui lòng nhập số điện thoại.";
  }

  const email = draft.email.trim();
  if (email && !EMAIL_PATTERN.test(email)) {
    errors.email = "Email chưa đúng định dạng.";
  }

  const countryCode = draft.countryCode.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(countryCode)) {
    errors.countryCode = "Vui lòng chọn quốc gia giao hàng.";
  }

  const province = draft.province.trim();
  if (!province) {
    errors.province =
      countryCode === "VN"
        ? "Vui lòng chọn tỉnh / thành phố."
        : "Vui lòng nhập tỉnh / bang / thành phố.";
  }

  const address = draft.address.trim();
  if (!address) {
    errors.address = "Vui lòng nhập địa chỉ giao hàng.";
  }

  const note = draft.note.trim();
  if (note.length > 1000) {
    errors.note = "Ghi chú tối đa 1.000 ký tự.";
  }

  const items: CreateLeadOrderItem[] = [];
  if (draft.lines.length === 0) {
    errors.items = "Vui lòng thêm ít nhất một sản phẩm.";
  } else {
    draft.lines.forEach((line, index) => {
      const lineError: LeadOrderLineErrors = {};
      if (!line.product) {
        lineError.productId = "Vui lòng chọn sản phẩm.";
      }

      const quantity = parseLineQuantity(line.quantity);
      if (quantity === null) {
        lineError.quantity = `Số lượng phải từ ${MIN_LINE_QUANTITY} đến ${MAX_LINE_QUANTITY}.`;
      }

      let unitPrice: number | null = null;
      if (line.product?.isQuoteOnly) {
        const parsedPrice = parseUnitPriceInput(line.unitPriceInput, currency);
        if (!parsedPrice.ok) {
          lineError.unitPrice = parsedPrice.error;
        } else {
          unitPrice = parsedPrice.value;
        }
      }

      if (lineError.productId || lineError.quantity || lineError.unitPrice) {
        errors.lineErrors[index] = lineError;
      } else if (line.product && quantity !== null) {
        items.push({
          productId: line.product.id,
          quantity,
          unitPrice: line.product.isQuoteOnly ? unitPrice : null,
        });
      }
    });
  }

  const hasTopError = Boolean(
    errors.customerName ||
    errors.phone ||
    errors.email ||
    errors.countryCode ||
    errors.province ||
    errors.address ||
    errors.note ||
    errors.paymentMethod ||
    errors.items,
  );

  if (hasTopError || Object.keys(errors.lineErrors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    body: {
      version,
      customerName,
      phone,
      email: email || null,
      countryCode,
      province,
      address,
      note: note || null,
      paymentMethod: draft.paymentMethod,
      items,
    },
  };
}

export type RequestIdEntry = {
  signature: string;
  requestId: string;
};

/** Returns a deterministic signature for an order request body (excluding requestId). */
export function getLeadOrderBodySignature(body: CreateLeadOrderBody): string {
  return JSON.stringify(body);
}

/**
 * Reuses the same requestId when submitting the exact same body again (idempotent retry),
 * and creates a new requestId whenever any field in the body changes.
 */
export function resolveLeadOrderRequest(
  body: CreateLeadOrderBody,
  previous: RequestIdEntry | null,
  generateId: () => string,
): { request: CreateLeadOrderRequest; entry: RequestIdEntry } {
  const signature = getLeadOrderBodySignature(body);
  const entry =
    previous && previous.signature === signature
      ? previous
      : { signature, requestId: generateId() };

  return {
    request: {
      requestId: entry.requestId,
      ...body,
    },
    entry,
  };
}
