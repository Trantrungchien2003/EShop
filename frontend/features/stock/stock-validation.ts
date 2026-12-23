import { getSaveErrorMessage, type SaveResult } from "@/lib/api/save-to-api";
import {
  formatSerialListPreview,
  MAX_SERIAL_BATCH,
  normalizeSerialNumber,
  parseSerialLines,
  readSerialNumbersFromPayload,
} from "@/lib/serial-numbers";

import type {
  LowStockLevelResponse,
  StockChangeResponse,
  StockRemovalReason,
} from "./types";

export const MIN_STOCK_QUANTITY = 1;
export const MAX_STOCK_QUANTITY = 100000;
export const MAX_LOW_STOCK_LEVEL = 1000000;
export const MAX_STOCK_NOTE_LENGTH = 500;

const VALID_REMOVAL_REASONS: readonly StockRemovalReason[] = [
  "damaged",
  "lost",
  "returnedToSupplier",
  "other",
];

export type StockFieldErrors = {
  quantity?: string;
  serialNumbers?: string;
  reason?: string;
  note?: string;
};

export type StockReceiptValidation =
  | { ok: true; value: { quantity: number; note: string | null } }
  | { ok: false; errors: StockFieldErrors };

export type StockSerialReceiptValidation =
  | {
      ok: true;
      value: {
        quantity: number;
        serialNumbers: string[];
        note: string | null;
      };
    }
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

export type StockSerialRemovalValidation =
  | {
      ok: true;
      value: {
        quantity: number;
        serialNumbers: string[];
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

/** Validates a serial-tracked stock receipt before submitting to POST /api/admin/stock/receipts. */
export function validateSerialStockReceipt(input: {
  serialText: string;
  note: string;
}): StockSerialReceiptValidation {
  const errors: StockFieldErrors = {};
  const parsed = parseSerialLines(input.serialText);

  if (parsed.lines.length === 0) {
    errors.serialNumbers = "Vui lòng nhập ít nhất 1 số serial.";
  } else if (parsed.invalid.length > 0) {
    errors.serialNumbers = `Số serial không hợp lệ: ${formatSerialListPreview(parsed.invalid)}. Chỉ gồm chữ A-Z, số 0-9 và . _ / -, bắt đầu bằng chữ hoặc số, tối đa 100 ký tự.`;
  } else if (parsed.duplicates.length > 0) {
    errors.serialNumbers = `Có số serial bị trùng trong danh sách: ${formatSerialListPreview(parsed.duplicates)}.`;
  } else if (parsed.valid.length > MAX_SERIAL_BATCH) {
    errors.serialNumbers = `Mỗi lần nhập tối đa ${MAX_SERIAL_BATCH} số serial.`;
  }

  const trimmedNote = input.note.trim();
  if (trimmedNote.length > MAX_STOCK_NOTE_LENGTH) {
    errors.note = "Ghi chú tối đa 500 ký tự.";
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      quantity: parsed.valid.length,
      serialNumbers: parsed.valid,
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

/** Validates a serial-tracked stock removal before submitting to POST /api/admin/stock/removals. */
export function validateSerialStockRemoval(input: {
  selectedSerials: readonly string[];
  reason: string;
  note: string;
}): StockSerialRemovalValidation {
  const errors: StockFieldErrors = {};
  const seen = new Set<string>();
  const serialNumbers: string[] = [];

  for (const raw of input.selectedSerials) {
    const normalized = normalizeSerialNumber(raw);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    serialNumbers.push(normalized);
  }

  if (serialNumbers.length === 0) {
    errors.serialNumbers = "Vui lòng chọn ít nhất 1 số serial để xuất kho.";
  } else if (serialNumbers.length > MAX_SERIAL_BATCH) {
    errors.serialNumbers = `Mỗi lần xuất tối đa ${MAX_SERIAL_BATCH} số serial.`;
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

  if (Object.keys(errors).length > 0 || !reason) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      quantity: serialNumbers.length,
      serialNumbers,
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
  options?: { requireNote?: boolean; tracksSerials?: boolean },
): StockMutationErrorState {
  if (result.status === "saved") {
    return { general: null, fields: {} };
  }

  if (result.status === "conflict") {
    if (result.reason === "notEnoughStock") {
      const stock =
        typeof result.data.stock === "number" ? result.data.stock : null;
      if (options?.tracksSerials) {
        const message =
          stock !== null
            ? `Chỉ còn ${stock} sản phẩm trong kho. Một số serial đang được giữ cho đơn đã xác nhận nhưng chưa gán.`
            : "Không đủ tồn kho để xuất. Một số serial đang được giữ cho đơn đã xác nhận nhưng chưa gán.";
        return {
          general: null,
          fields: { serialNumbers: message },
        };
      }
      if (stock !== null) {
        return {
          general: null,
          fields: { quantity: `Chỉ còn ${stock} sản phẩm trong kho.` },
        };
      }
      return { general: "Không đủ tồn kho để xuất.", fields: {} };
    }

    if (result.reason === "serialsTaken") {
      const taken = readSerialNumbersFromPayload(result.data.serialNumbers);
      return {
        general: null,
        fields: {
          serialNumbers:
            taken.length > 0
              ? `Các số serial sau đã có trong cửa hàng: ${formatSerialListPreview(taken)}.`
              : "Có số serial đã tồn tại trong cửa hàng.",
        },
      };
    }

    if (result.reason === "serialsNotInStock") {
      const missing = readSerialNumbersFromPayload(result.data.serialNumbers);
      return {
        general: null,
        fields: {
          serialNumbers:
            missing.length > 0
              ? `Các số serial sau không còn trong kho: ${formatSerialListPreview(missing)}. Danh sách serial trong kho đã được tải lại.`
              : "Có số serial không còn trong kho. Danh sách serial trong kho đã được tải lại.",
        },
      };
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
  let quantityError: string | undefined;
  for (const rawKey of Object.keys(result.errors)) {
    const key = normalizeErrorKey(rawKey);
    if (key === "quantity") {
      quantityError = options?.tracksSerials
        ? "Số lượng serial không hợp lệ hoặc tồn sau khi nhập vượt quá 1.000.000."
        : "Số lượng phải là số nguyên từ 1 đến 100.000, và tồn sau khi nhập không quá 1.000.000.";
    } else if (key === "serialNumbers") {
      fields.serialNumbers =
        "Danh sách số serial không hợp lệ, bị trùng hoặc vượt quá 500 số mỗi lần.";
    } else if (key === "reason") {
      fields.reason = "Vui lòng chọn lý do xuất kho hợp lệ.";
    } else if (key === "note") {
      fields.note = options?.requireNote
        ? "Vui lòng nhập ghi chú khi chọn lý do Khác (tối đa 500 ký tự)."
        : "Ghi chú tối đa 500 ký tự.";
    }
  }

  let general: string | null = null;
  if (quantityError) {
    if (options?.tracksSerials) {
      if (fields.serialNumbers) {
        general = quantityError;
      } else {
        fields.serialNumbers = quantityError;
      }
    } else {
      fields.quantity = quantityError;
    }
  }

  return {
    general:
      general ??
      (Object.keys(fields).length > 0 ? null : getSaveErrorMessage(result)),
    fields,
  };
}

export type LowStockLevelValidation =
  { ok: true; value: number | null } | { ok: false; error: string };

export type LowStockLevelErrorState = {
  general: string | null;
  lowStockLevel?: string;
};

/** Validates the low-stock threshold input (empty = disabled, or integer 0..1,000,000). */
export function validateLowStockLevel(raw: string): LowStockLevelValidation {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }

  if (!/^\d+$/.test(trimmed)) {
    return {
      ok: false,
      error: "Ngưỡng cảnh báo phải là số nguyên từ 0 đến 1.000.000.",
    };
  }

  const parsed = Number(trimmed);
  if (
    !Number.isSafeInteger(parsed) ||
    parsed < 0 ||
    parsed > MAX_LOW_STOCK_LEVEL
  ) {
    return {
      ok: false,
      error: "Ngưỡng cảnh báo phải là số nguyên từ 0 đến 1.000.000.",
    };
  }

  return { ok: true, value: parsed };
}

/** Maps a failed saveToApi response from PUT /api/admin/stock/{productId}/low-stock-level. */
export function readLowStockLevelErrors(
  result: SaveResult<LowStockLevelResponse>,
): LowStockLevelErrorState {
  if (result.status === "saved") {
    return { general: null };
  }

  if (result.status === "notFound") {
    return { general: "Sản phẩm không còn tồn tại." };
  }

  if (result.status === "invalid") {
    const hasFieldError = Object.keys(result.errors).some(
      (rawKey) => normalizeErrorKey(rawKey) === "lowStockLevel",
    );
    if (hasFieldError) {
      return {
        general: null,
        lowStockLevel: "Ngưỡng cảnh báo phải là số nguyên từ 0 đến 1.000.000.",
      };
    }
  }

  return { general: getSaveErrorMessage(result) };
}
