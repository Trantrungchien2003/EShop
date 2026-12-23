import { getSaveErrorMessage, type SaveResult } from "@/lib/api/save-to-api";

import type { StockChangeResponse, StockRemovalReason } from "./types";

export const MIN_STOCK_QUANTITY = 1;
export const MAX_STOCK_QUANTITY = 100000;
export const MAX_STOCK_NOTE_LENGTH = 500;

const VALID_REMOVAL_REASONS: readonly StockRemovalReason[] = [
  "damaged",
  "lost",
  "returnedToSupplier",
  "other",
];

export type StockFieldErrors = {
  quantity?: string;
  reason?: string;
  note?: string;
};

export type StockReceiptValidation =
  | { ok: true; value: { quantity: number; note: string | null } }
  | { ok: false; errors: StockFieldErrors };

export type StockRemovalValidation =
  | {
      ok: true;
      value: {
        quantity: number;
        reason: StockRemovalReason;
        note: string | null;
      };
    }
  | { ok: false; errors: StockFieldErrors };

export type StockMutationErrorState = {
  general: string | null;
  fields: StockFieldErrors;
};

export function isStockRemovalReason(
  value: string,
): value is StockRemovalReason {
  return VALID_REMOVAL_REASONS.some((reason) => reason === value);
}

function validateQuantity(rawQuantity: string): {
  value: number | null;
  error?: string;
} {
  const trimmed = rawQuantity.trim();
  if (!trimmed) {
    return { value: null, error: "Vui lòng nhập số lượng." };
  }
  if (!/^\d+$/.test(trimmed)) {
    return {
      value: null,
      error: "Số lượng phải là số nguyên từ 1 đến 100.000.",
    };
  }
  const parsed = Number(trimmed);
  if (parsed < MIN_STOCK_QUANTITY || parsed > MAX_STOCK_QUANTITY) {
    return {
      value: null,
      error: "Số lượng phải là số nguyên từ 1 đến 100.000.",
    };
  }
  return { value: parsed };
}

/** Validates the stock receipt form before submitting to POST /api/admin/stock/receipts. */
export function validateStockReceipt(input: {
  quantity: string;
  note: string;
}): StockReceiptValidation {
  const errors: StockFieldErrors = {};
  const quantityResult = validateQuantity(input.quantity);
  if (quantityResult.error) {
    errors.quantity = quantityResult.error;
  }

  const trimmedNote = input.note.trim();
  if (trimmedNote.length > MAX_STOCK_NOTE_LENGTH) {
    errors.note = "Ghi chú tối đa 500 ký tự.";
  }

  if (Object.keys(errors).length > 0 || quantityResult.value === null) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      quantity: quantityResult.value,
      note: trimmedNote || null,
    },
  };
}

/** Validates the stock removal form before submitting to POST /api/admin/stock/removals. */
export function validateStockRemoval(input: {
  quantity: string;
  reason: string;
  note: string;
}): StockRemovalValidation {
  const errors: StockFieldErrors = {};
  const quantityResult = validateQuantity(input.quantity);
  if (quantityResult.error) {
    errors.quantity = quantityResult.error;
  }

  const reason = isStockRemovalReason(input.reason) ? input.reason : null;
  if (!reason) {
    errors.reason = "Vui lòng chọn lý do xuất kho.";
  }

  const trimmedNote = input.note.trim();
  if (reason === "other" && !trimmedNote) {
    errors.note = "Vui lòng nhập ghi chú khi chọn lý do Khác.";
  } else if (trimmedNote.length > MAX_STOCK_NOTE_LENGTH) {
    errors.note = "Ghi chú tối đa 500 ký tự.";
  }

  if (
    Object.keys(errors).length > 0 ||
    quantityResult.value === null ||
    !reason
  ) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      quantity: quantityResult.value,
      reason,
      note: trimmedNote || null,
    },
  };
}

function normalizeErrorKey(rawKey: string): string {
  if (!rawKey) return rawKey;
  return rawKey[0].toLowerCase() + rawKey.slice(1);
}

/** Maps a failed saveToApi response from stock receipt/removal endpoints to Vietnamese messages. */
export function readStockMutationErrors(
  result: SaveResult<StockChangeResponse>,
  options?: { requireNote?: boolean },
): StockMutationErrorState {
  if (result.status === "saved") {
    return { general: null, fields: {} };
  }

  if (result.status === "conflict") {
    if (result.reason === "notEnoughStock") {
      const stock =
        typeof result.data.stock === "number" ? result.data.stock : null;
      if (stock !== null) {
        return {
          general: null,
          fields: { quantity: `Chỉ còn ${stock} sản phẩm trong kho.` },
        };
      }
      return { general: "Không đủ tồn kho để xuất.", fields: {} };
    }
    return { general: getSaveErrorMessage(result), fields: {} };
  }

  if (result.status === "notFound") {
    return { general: "Sản phẩm không còn tồn tại.", fields: {} };
  }

  if (result.status !== "invalid") {
    return { general: getSaveErrorMessage(result), fields: {} };
  }

  const fields: StockFieldErrors = {};
  for (const rawKey of Object.keys(result.errors)) {
    const key = normalizeErrorKey(rawKey);
    if (key === "quantity") {
      fields.quantity =
        "Số lượng phải là số nguyên từ 1 đến 100.000, và tồn sau khi nhập không quá 1.000.000.";
    } else if (key === "reason") {
      fields.reason = "Vui lòng chọn lý do xuất kho hợp lệ.";
    } else if (key === "note") {
      fields.note = options?.requireNote
        ? "Vui lòng nhập ghi chú khi chọn lý do Khác (tối đa 500 ký tự)."
        : "Ghi chú tối đa 500 ký tự.";
    }
  }

  return {
    general:
      Object.keys(fields).length > 0 ? null : getSaveErrorMessage(result),
    fields,
  };
}
