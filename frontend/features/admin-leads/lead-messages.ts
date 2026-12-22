import type { LeadOrderFieldErrors } from "./lead-order-payload";
import type { CreateLeadOrderResult, LeadUpdateResult } from "./types";

export const LEAD_OUTDATED_MESSAGE = "Yêu cầu vừa được người khác thay đổi";

export type LeadUpdateErrorState = {
  general: string | null;
  outdated: boolean;
  fields: {
    status?: string;
    assignedToId?: string;
    staffNote?: string;
  };
};

export type LeadOrderErrorState = {
  general: string | null;
  outdated: boolean;
  alreadyConverted: boolean;
  fields: LeadOrderFieldErrors;
};

const EMPTY_ORDER_FIELDS: LeadOrderFieldErrors = { lineErrors: {} };

function normalizeKey(rawKey: string): string {
  if (!rawKey) return rawKey;
  return rawKey[0].toLowerCase() + rawKey.slice(1);
}

/** Maps a failed PUT /api/admin/leads/{id} result into Vietnamese messages. */
export function readLeadUpdateErrors(
  result: LeadUpdateResult,
): LeadUpdateErrorState {
  if (result.status === "saved") {
    return { general: null, outdated: false, fields: {} };
  }
  if (result.status === "outdated") {
    return {
      general: `${LEAD_OUTDATED_MESSAGE}.`,
      outdated: true,
      fields: {},
    };
  }
  if (result.status === "signedOut") {
    return {
      general: "Phiên đăng nhập đã hết. Hãy mở tab mới, đăng nhập rồi thử lại.",
      outdated: false,
      fields: {},
    };
  }
  if (result.status === "forbidden") {
    return {
      general: "Bạn không có quyền thực hiện thao tác này.",
      outdated: false,
      fields: {},
    };
  }
  if (result.status === "notFound") {
    return {
      general: "Yêu cầu báo giá này không còn tồn tại.",
      outdated: false,
      fields: {},
    };
  }
  if (result.status !== "invalid") {
    return {
      general: "Chưa lưu được. Vui lòng thử lại sau.",
      outdated: false,
      fields: {},
    };
  }

  const fields: LeadUpdateErrorState["fields"] = {};
  for (const [rawKey] of Object.entries(result.errors)) {
    const key = normalizeKey(rawKey);
    if (key === "status") {
      fields.status = "Trạng thái không hợp lệ hoặc không thể thay đổi.";
    } else if (key === "assignedToId") {
      fields.assignedToId = "Nhân viên phụ trách không hợp lệ hoặc đã bị khóa.";
    } else if (key === "staffNote") {
      fields.staffNote = "Ghi chú nội bộ tối đa 2.000 ký tự.";
    }
  }

  return {
    general: "Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.",
    outdated: false,
    fields,
  };
}

const ITEM_ERROR_PATTERN = /^items(?:\[(\d+)\]|\.(\d+))\.(\w+)$/i;

/** Maps a failed POST /api/admin/leads/{id}/order result into Vietnamese general and per-field errors. */
export function readLeadOrderErrors(
  result: CreateLeadOrderResult,
): LeadOrderErrorState {
  if (result.status === "saved") {
    return {
      general: null,
      outdated: false,
      alreadyConverted: false,
      fields: { lineErrors: {} },
    };
  }
  if (result.status === "outdated") {
    return {
      general: `${LEAD_OUTDATED_MESSAGE}.`,
      outdated: true,
      alreadyConverted: false,
      fields: { lineErrors: {} },
    };
  }
  if (result.status === "alreadyConverted") {
    return {
      general:
        "Yêu cầu này đã có đơn hàng chưa bị hủy nên không thể tạo thêm đơn.",
      outdated: false,
      alreadyConverted: true,
      fields: { lineErrors: {} },
    };
  }
  if (result.status === "signedOut") {
    return {
      general: "Phiên đăng nhập đã hết. Hãy mở tab mới, đăng nhập rồi thử lại.",
      outdated: false,
      alreadyConverted: false,
      fields: { lineErrors: {} },
    };
  }
  if (result.status === "forbidden") {
    return {
      general: "Bạn không có quyền tạo đơn hàng.",
      outdated: false,
      alreadyConverted: false,
      fields: { lineErrors: {} },
    };
  }
  if (result.status === "notFound") {
    return {
      general: "Yêu cầu báo giá này không còn tồn tại.",
      outdated: false,
      alreadyConverted: false,
      fields: { lineErrors: {} },
    };
  }
  if (result.status === "conflict") {
    return {
      general: "Không thể tạo đơn hàng do xung đột dữ liệu. Hãy tải lại trang.",
      outdated: false,
      alreadyConverted: false,
      fields: { lineErrors: {} },
    };
  }
  if (result.status !== "invalid") {
    return {
      general: "Chưa tạo được đơn hàng. Vui lòng thử lại sau.",
      outdated: false,
      alreadyConverted: false,
      fields: { ...EMPTY_ORDER_FIELDS, lineErrors: {} },
    };
  }

  const fields: LeadOrderFieldErrors = { lineErrors: {} };

  for (const [rawKey] of Object.entries(result.errors)) {
    const itemMatch = ITEM_ERROR_PATTERN.exec(rawKey);
    if (itemMatch) {
      const index = Number(itemMatch[1] ?? itemMatch[2]);
      const fieldName = normalizeKey(itemMatch[3] ?? "");
      const existing = fields.lineErrors[index] ?? {};

      if (fieldName === "productId") {
        existing.productId =
          "Sản phẩm không tồn tại hoặc đang ẩn, không thể đặt hàng.";
      } else if (fieldName === "quantity") {
        existing.quantity = "Số lượng phải từ 1 đến 99.";
      } else if (fieldName === "unitPrice") {
        existing.unitPrice =
          "Giá thỏa thuận không hợp lệ (chỉ nhập cho sản phẩm báo giá, lớn hơn 0, VND là số nguyên).";
      }
      fields.lineErrors[index] = existing;
      continue;
    }

    const key = normalizeKey(rawKey);
    if (key === "customerName") {
      fields.customerName = "Tên khách hàng không hợp lệ.";
    } else if (key === "phone") {
      fields.phone = "Số điện thoại không hợp lệ.";
    } else if (key === "email") {
      fields.email = "Email không hợp lệ.";
    } else if (key === "countryCode") {
      fields.countryCode = "Quốc gia giao hàng không hợp lệ.";
    } else if (key === "province") {
      fields.province = "Tỉnh / thành phố không hợp lệ.";
    } else if (key === "address") {
      fields.address = "Địa chỉ giao hàng không hợp lệ.";
    } else if (key === "note") {
      fields.note = "Ghi chú không hợp lệ.";
    } else if (key === "paymentMethod") {
      fields.paymentMethod = "Phương thức thanh toán không hợp lệ.";
    } else if (key === "items") {
      fields.items = "Danh sách sản phẩm chưa hợp lệ.";
    }
  }

  return {
    general: "Thông tin đơn hàng chưa hợp lệ. Vui lòng kiểm tra lại.",
    outdated: false,
    alreadyConverted: false,
    fields,
  };
}
