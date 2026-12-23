import { formatPrice, type Currency } from "@/lib/format-price";
import { formatVietnamTime } from "@/lib/vietnam-time";

import { ORDER_STATUS_LABELS } from "./order-labels";
import type { OrderHistoryEntry } from "./types";

export type FormattedHistoryEntry = {
  who: string;
  when: string;
  summary: string;
  note: string | null;
};

/** Converts an order history entry into plain Vietnamese text for the timeline. */
export function formatOrderHistoryEntry(
  entry: OrderHistoryEntry,
  currency: Currency,
): FormattedHistoryEntry {
  const when = formatVietnamTime(entry.at);
  const noteText = entry.note?.trim() || null;

  const who = entry.userEmail
    ? entry.userEmail
    : entry.kind === "status" && entry.status === "new"
      ? "Khách hàng"
      : "Hệ thống";

  if (entry.kind === "status") {
    switch (entry.status) {
      case "new":
        return {
          who,
          when,
          summary: "Đặt đơn hàng mới.",
          note: noteText,
        };
      case "confirmed":
        return {
          who,
          when,
          summary:
            entry.amount !== null
              ? `Xác nhận đơn hàng với phí vận chuyển ${formatPrice(entry.amount, currency)}.`
              : "Xác nhận đơn hàng.",
          note: noteText,
        };
      case "shipping":
        return {
          who,
          when,
          summary: "Chuyển đơn hàng sang trạng thái Đang giao.",
          note: noteText,
        };
      case "completed":
        return {
          who,
          when,
          summary: "Đánh dấu đơn hàng đã hoàn thành.",
          note: noteText,
        };
      case "cancelled":
        return {
          who,
          when,
          summary: noteText
            ? `Hủy đơn hàng. Lý do: ${noteText}`
            : "Hủy đơn hàng.",
          note: null,
        };
      default: {
        const label = entry.status ? ORDER_STATUS_LABELS[entry.status] : "mới";
        return {
          who,
          when,
          summary: `Cập nhật trạng thái đơn hàng sang ${label}.`,
          note: noteText,
        };
      }
    }
  }

  if (entry.kind === "shippingFee") {
    return {
      who,
      when,
      summary:
        entry.amount !== null
          ? `Cập nhật phí vận chuyển thành ${formatPrice(entry.amount, currency)}.`
          : "Cập nhật phí vận chuyển.",
      note: noteText,
    };
  }

  if (entry.kind === "payment") {
    if (!entry.userEmail && noteText) {
      const vnPayMatch = /^VnPay(?:\s+(.+))?$/i.exec(noteText);
      if (vnPayMatch) {
        const transactionNo = vnPayMatch[1]?.trim();
        return {
          who,
          when,
          summary: transactionNo
            ? `Đã nhận thanh toán VNPay (mã giao dịch ${transactionNo})`
            : "Đã nhận thanh toán VNPay",
          note: null,
        };
      }
    }

    if (entry.amount !== null && entry.amount > 0) {
      return {
        who,
        when,
        summary: `Đánh dấu đã nhận thanh toán ${formatPrice(entry.amount, currency)}.`,
        note: noteText,
      };
    }
    return {
      who,
      when,
      summary: "Bỏ đánh dấu đã nhận tiền.",
      note: noteText,
    };
  }

  if (entry.kind === "serials") {
    return {
      who,
      when,
      summary: noteText ? `Serial: ${noteText}` : "Serial: Cập nhật số serial.",
      note: null,
    };
  }

  return {
    who,
    when,
    summary: noteText ? `Thêm ghi chú: ${noteText}` : "Thêm ghi chú.",
    note: null,
  };
}
