import type {
  InsufficientStockItem,
  MissingSerialsItem,
  OrderMutationResult,
} from "./types";

export const ORDER_OUTDATED_MESSAGE = "Đơn hàng vừa được người khác thay đổi";

export type OrderActionErrorState = {
  general: string | null;
  outdated: boolean;
  insufficientStock: InsufficientStockItem[];
  missingSerials: MissingSerialsItem[];
  fields: {
    status?: string;
    shippingFee?: string;
    note?: string;
    isPaid?: string;
  };
};

const FIELD_FALLBACK_MESSAGES = {
  status: "Không thể chuyển sang trạng thái này ở thời điểm hiện tại.",
  shippingFee:
    "Phí vận chuyển không hợp lệ hoặc không thể sửa ở trạng thái này.",
  note: "Ghi chú không hợp lệ (tối đa 1.000 ký tự).",
  isPaid: "Không thể cập nhật trạng thái thanh toán cho đơn hàng này.",
} as const;

function normalizeKey(rawKey: string): string {
  if (!rawKey) return rawKey;
  return rawKey[0].toLowerCase() + rawKey.slice(1);
}

/** Maps a failed admin order mutation result into Vietnamese messages and structured conflict data. */
export function readOrderActionErrors(
  result: OrderMutationResult,
): OrderActionErrorState {
  if (result.status === "saved") {
    return {
      general: null,
      outdated: false,
      insufficientStock: [],
      missingSerials: [],
      fields: {},
    };
  }

  if (result.status === "outdated") {
    return {
      general: `${ORDER_OUTDATED_MESSAGE}.`,
      outdated: true,
      insufficientStock: [],
      missingSerials: [],
      fields: {},
    };
  }

  if (result.status === "notEnoughStock") {
    return {
      general: "Không đủ tồn kho để xác nhận đơn hàng.",
      outdated: false,
      insufficientStock: result.items,
      missingSerials: [],
      fields: {},
    };
  }

  if (result.status === "missingSerials") {
    return {
      general: "Chưa gán đủ số serial để bắt đầu giao hàng.",
      outdated: false,
      insufficientStock: [],
      missingSerials: result.items,
      fields: {},
    };
  }

  if (result.status === "signedOut") {
    return {
      general: "Phiên đăng nhập đã hết. Hãy mở tab mới, đăng nhập rồi thử lại.",
      outdated: false,
      insufficientStock: [],
      missingSerials: [],
      fields: {},
    };
  }

  if (result.status === "forbidden") {
    return {
      general: "Bạn không có quyền thực hiện thao tác này.",
      outdated: false,
      insufficientStock: [],
      missingSerials: [],
      fields: {},
    };
  }

  if (result.status === "notFound") {
    return {
      general: "Đơn hàng này không còn tồn tại.",
      outdated: false,
      insufficientStock: [],
      missingSerials: [],
      fields: {},
    };
  }

  if (result.status === "conflict") {
    return {
      general:
        "Không thể thực hiện thao tác do xung đột dữ liệu. Hãy tải lại trang.",
      outdated: false,
      insufficientStock: [],
      missingSerials: [],
      fields: {},
    };
  }

  if (result.status !== "invalid") {
    return {
      general: "Chưa thực hiện được. Vui lòng thử lại sau.",
      outdated: false,
      insufficientStock: [],
      missingSerials: [],
      fields: {},
    };
  }

  const fields: OrderActionErrorState["fields"] = {};
  let general = "Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.";

  for (const [rawKey] of Object.entries(result.errors)) {
    const key = normalizeKey(rawKey);
    if (key === "status") {
      fields.status = FIELD_FALLBACK_MESSAGES.status;
      general = FIELD_FALLBACK_MESSAGES.status;
    } else if (key === "shippingFee") {
      fields.shippingFee = FIELD_FALLBACK_MESSAGES.shippingFee;
    } else if (key === "note") {
      fields.note = FIELD_FALLBACK_MESSAGES.note;
    } else if (key === "isPaid") {
      fields.isPaid = FIELD_FALLBACK_MESSAGES.isPaid;
      general = FIELD_FALLBACK_MESSAGES.isPaid;
    }
  }

  return {
    general,
    outdated: false,
    insufficientStock: [],
    missingSerials: [],
    fields,
  };
}
