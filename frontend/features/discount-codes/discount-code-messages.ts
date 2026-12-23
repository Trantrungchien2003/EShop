import { getSaveErrorMessage, type SaveResult } from "@/lib/api/save-to-api";

import type {
  DiscountCodeFieldErrors,
  DiscountCodeFieldName,
} from "./discount-code-validation";

export type DiscountCodeSaveErrorState = {
  general: string | null;
  outdated: boolean;
  fields: DiscountCodeFieldErrors;
};

const FIELD_FALLBACK_MESSAGES: Record<DiscountCodeFieldName, string> = {
  code: "Mã giảm giá chưa hợp lệ hoặc đã được sử dụng nên không thể đổi.",
  kind: "Loại giảm giá chưa hợp lệ.",
  percent: "Phần trăm giảm phải là số nguyên từ 1 đến 90.",
  amountVnd: "Số tiền giảm VND chưa hợp lệ.",
  amountUsd: "Số tiền giảm USD chưa hợp lệ.",
  minOrderVnd: "Đơn tối thiểu VND chưa hợp lệ.",
  minOrderUsd: "Đơn tối thiểu USD chưa hợp lệ.",
  startAt: "Thời gian bắt đầu chưa hợp lệ.",
  endAt: "Thời gian kết thúc phải sau thời gian bắt đầu.",
  maxUses:
    "Số lần dùng tối đa phải từ 1 trở lên và không nhỏ hơn số lần đã dùng.",
  note: "Ghi chú tối đa 500 ký tự.",
};

const KNOWN_FIELDS: ReadonlySet<string> = new Set<DiscountCodeFieldName>(
  Object.keys(FIELD_FALLBACK_MESSAGES) as DiscountCodeFieldName[],
);

function normalizeFieldKey(rawKey: string): string {
  if (!rawKey) return rawKey;
  return rawKey[0].toLowerCase() + rawKey.slice(1);
}

/** Maps a failed saveToApi result for POST/PUT /api/admin/discount-codes to field and general messages. */
export function readDiscountCodeSaveErrors(
  result: SaveResult,
): DiscountCodeSaveErrorState {
  if (result.status === "saved") {
    return { general: null, outdated: false, fields: {} };
  }

  if (result.status === "outdated") {
    return {
      general:
        "Mã giảm giá này vừa được người khác sửa hoặc vừa có đơn sử dụng. Hãy tải lại trang rồi sửa lại.",
      outdated: true,
      fields: {},
    };
  }

  if (result.status === "duplicate") {
    const hasCode = result.fields.some(
      (field) => normalizeFieldKey(field) === "code",
    );
    if (hasCode) {
      return {
        general: "Mã giảm giá này đã tồn tại. Vui lòng nhập mã khác.",
        outdated: false,
        fields: { code: "Mã giảm giá này đã có." },
      };
    }
    return {
      general: getSaveErrorMessage(result),
      outdated: false,
      fields: {},
    };
  }

  if (result.status === "invalid") {
    const fields: DiscountCodeFieldErrors = {};
    for (const rawKey of Object.keys(result.errors)) {
      const key = normalizeFieldKey(rawKey);
      if (KNOWN_FIELDS.has(key)) {
        const fieldName = key as DiscountCodeFieldName;
        fields[fieldName] = FIELD_FALLBACK_MESSAGES[fieldName];
      }
    }

    return {
      general:
        "Thông tin chưa hợp lệ. Vui lòng kiểm tra lại các ô được đánh dấu.",
      outdated: false,
      fields,
    };
  }

  return {
    general: getSaveErrorMessage(result),
    outdated: false,
    fields: {},
  };
}

/** Maps a failed saveToApi result for DELETE /api/admin/discount-codes/{id} to a Vietnamese message. */
export function readDiscountCodeDeleteError(result: SaveResult): string {
  if (result.status === "conflict" && result.reason === "inUse") {
    return "Mã giảm giá đã được sử dụng hoặc đang gắn với đơn hàng nên không thể xóa. Bạn chỉ có thể tắt mã này.";
  }

  return (
    getSaveErrorMessage(result) ??
    "Chưa xóa được mã giảm giá. Vui lòng thử lại sau."
  );
}
