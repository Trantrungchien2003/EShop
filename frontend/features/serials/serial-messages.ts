import { getSaveErrorMessage, type SaveResult } from "@/lib/api/save-to-api";
import {
  formatSerialListPreview,
  parseSerialLines,
  readSerialNumbersFromPayload,
} from "@/lib/serial-numbers";

import type { AssignSerialsResponse, SerialStatus } from "./types";

export const SERIAL_STATUS_LABELS: Record<SerialStatus, string> = {
  inStock: "Trong kho",
  sold: "Đã bán",
  removed: "Đã xuất khỏi kho",
};

export type SerialAssignmentValidation =
  { ok: true; serialNumbers: string[] } | { ok: false; error: string };

export type AssignSerialsErrorState = {
  fieldError: string | null;
  generalError: string | null;
  shouldRefresh: boolean;
};

export function getSerialStatusLabel(status: SerialStatus): string {
  return SERIAL_STATUS_LABELS[status];
}

/** Validates serial lines before calling PUT /api/admin/stock/orders/{orderId}/items/{itemId}/serials. */
export function validateSerialAssignment(input: {
  serialText: string;
  maxQuantity: number;
}): SerialAssignmentValidation {
  const parsed = parseSerialLines(input.serialText);

  if (parsed.invalid.length > 0) {
    return {
      ok: false,
      error: `Số serial không hợp lệ: ${formatSerialListPreview(parsed.invalid)}. Chỉ gồm chữ A-Z, số 0-9 và . _ / -, bắt đầu bằng chữ hoặc số, tối đa 100 ký tự.`,
    };
  }

  if (parsed.duplicates.length > 0) {
    return {
      ok: false,
      error: `Có số serial bị trùng trong danh sách: ${formatSerialListPreview(parsed.duplicates)}.`,
    };
  }

  if (parsed.valid.length > input.maxQuantity) {
    return {
      ok: false,
      error: `Chỉ được gán tối đa ${input.maxQuantity} số serial cho dòng sản phẩm này (đang nhập ${parsed.valid.length}).`,
    };
  }

  return { ok: true, serialNumbers: parsed.valid };
}

function normalizeErrorKey(rawKey: string): string {
  if (!rawKey) return rawKey;
  return rawKey[0].toLowerCase() + rawKey.slice(1);
}

/** Maps a failed PUT .../serials response to Vietnamese messages and refresh hints. */
export function readAssignSerialsError(
  result: SaveResult<AssignSerialsResponse>,
): AssignSerialsErrorState {
  if (result.status === "saved") {
    return { fieldError: null, generalError: null, shouldRefresh: false };
  }

  if (result.status === "outdated") {
    return {
      fieldError: null,
      generalError:
        "Đơn vừa được người khác cập nhật. Danh sách serial đã được tải lại, hãy kiểm tra rồi lưu lại.",
      shouldRefresh: true,
    };
  }

  if (result.status === "notFound") {
    return {
      fieldError: null,
      generalError: "Đơn hàng hoặc dòng sản phẩm không còn tồn tại.",
      shouldRefresh: true,
    };
  }

  if (result.status === "conflict") {
    if (result.reason === "orderNotConfirmed") {
      return {
        fieldError: null,
        generalError:
          "Đơn hàng không còn ở trạng thái Đã xác nhận nên không thể gán serial.",
        shouldRefresh: true,
      };
    }

    if (result.reason === "serialsNotInStock") {
      const missing = readSerialNumbersFromPayload(result.data.serialNumbers);
      return {
        fieldError:
          missing.length > 0
            ? `Các số serial sau không có trong kho của sản phẩm này: ${formatSerialListPreview(missing)}.`
            : "Có số serial không còn trong kho của sản phẩm này.",
        generalError: null,
        shouldRefresh: false,
      };
    }

    return {
      fieldError: null,
      generalError: getSaveErrorMessage(result),
      shouldRefresh: false,
    };
  }

  if (result.status === "invalid") {
    const keys = Object.keys(result.errors).map(normalizeErrorKey);
    if (keys.includes("serialNumbers")) {
      return {
        fieldError:
          "Danh sách số serial không hợp lệ, bị trùng hoặc vượt quá số lượng cho phép.",
        generalError: null,
        shouldRefresh: false,
      };
    }
    if (keys.includes("version")) {
      return {
        fieldError: null,
        generalError: "Thiếu phiên bản đơn hàng. Đang tải lại dữ liệu…",
        shouldRefresh: true,
      };
    }
  }

  return {
    fieldError: null,
    generalError: getSaveErrorMessage(result),
    shouldRefresh: false,
  };
}
