import { describe, expect, it } from "vitest";

import { formatOrderHistoryEntry } from "./order-history";

const AT = "2026-12-21T07:05:00+00:00";

describe("formatOrderHistoryEntry", () => {
  it("formats initial customer order creation", () => {
    expect(
      formatOrderHistoryEntry(
        {
          kind: "status",
          status: "new",
          note: null,
          amount: null,
          userEmail: null,
          at: AT,
        },
        "VND",
      ),
    ).toEqual({
      who: "Khách hàng",
      when: "14:05 21/12/2026",
      summary: "Đặt đơn hàng mới.",
      note: null,
    });
  });

  it("formats confirmation with shipping fee in VND", () => {
    const result = formatOrderHistoryEntry(
      {
        kind: "status",
        status: "confirmed",
        note: null,
        amount: 30000,
        userEmail: "sales@shop.vn",
        at: AT,
      },
      "VND",
    );

    expect(result.who).toBe("sales@shop.vn");
    expect(result.when).toBe("14:05 21/12/2026");
    expect(result.summary).toContain("Xác nhận đơn hàng với phí vận chuyển");
    expect(result.summary).toContain("30.000");
  });

  it("formats shipping, completion, and cancellation with reason", () => {
    expect(
      formatOrderHistoryEntry(
        {
          kind: "status",
          status: "shipping",
          note: null,
          amount: null,
          userEmail: "sales@shop.vn",
          at: AT,
        },
        "USD",
      ).summary,
    ).toBe("Chuyển đơn hàng sang trạng thái Đang giao.");

    expect(
      formatOrderHistoryEntry(
        {
          kind: "status",
          status: "completed",
          note: null,
          amount: null,
          userEmail: "sales@shop.vn",
          at: AT,
        },
        "USD",
      ).summary,
    ).toBe("Đánh dấu đơn hàng đã hoàn thành.");

    expect(
      formatOrderHistoryEntry(
        {
          kind: "status",
          status: "cancelled",
          note: "Khách đổi ý",
          amount: null,
          userEmail: "sales@shop.vn",
          at: AT,
        },
        "VND",
      ),
    ).toEqual({
      who: "sales@shop.vn",
      when: "14:05 21/12/2026",
      summary: "Hủy đơn hàng. Lý do: Khách đổi ý",
      note: null,
    });
  });

  it("formats shippingFee, payment, and note entries", () => {
    expect(
      formatOrderHistoryEntry(
        {
          kind: "shippingFee",
          status: "confirmed",
          note: null,
          amount: 15.5,
          userEmail: "sales@shop.vn",
          at: AT,
        },
        "USD",
      ).summary,
    ).toBe("Cập nhật phí vận chuyển thành $15.50.");

    expect(
      formatOrderHistoryEntry(
        {
          kind: "payment",
          status: "confirmed",
          note: null,
          amount: 120,
          userEmail: "sales@shop.vn",
          at: AT,
        },
        "USD",
      ).summary,
    ).toBe("Đánh dấu đã nhận thanh toán $120.00.");

    expect(
      formatOrderHistoryEntry(
        {
          kind: "payment",
          status: "confirmed",
          note: null,
          amount: 0,
          userEmail: "sales@shop.vn",
          at: AT,
        },
        "VND",
      ).summary,
    ).toBe("Bỏ đánh dấu đã nhận tiền.");

    expect(
      formatOrderHistoryEntry(
        {
          kind: "note",
          status: "confirmed",
          note: "Giao giờ hành chính",
          amount: null,
          userEmail: "sales@shop.vn",
          at: AT,
        },
        "VND",
      ).summary,
    ).toBe("Thêm ghi chú: Giao giờ hành chính");
  });

  it("formats automatic VNPay payment entries with and without a transaction number", () => {
    expect(
      formatOrderHistoryEntry(
        {
          kind: "payment",
          status: "confirmed",
          note: "VnPay 14567890",
          amount: 1530000,
          userEmail: null,
          at: AT,
        },
        "VND",
      ),
    ).toEqual({
      who: "Hệ thống",
      when: "14:05 21/12/2026",
      summary: "Đã nhận thanh toán VNPay (mã giao dịch 14567890)",
      note: null,
    });

    expect(
      formatOrderHistoryEntry(
        {
          kind: "payment",
          status: "confirmed",
          note: "VnPay",
          amount: 1530000,
          userEmail: null,
          at: AT,
        },
        "VND",
      ),
    ).toEqual({
      who: "Hệ thống",
      when: "14:05 21/12/2026",
      summary: "Đã nhận thanh toán VNPay",
      note: null,
    });
  });

  it("formats serial assignment history entries", () => {
    expect(
      formatOrderHistoryEntry(
        {
          kind: "serials",
          status: "confirmed",
          note: "XP-Q200: SN-001, SN-002",
          amount: null,
          userEmail: "warehouse@example.com",
          at: AT,
        },
        "VND",
      ),
    ).toEqual({
      who: "warehouse@example.com",
      when: "14:05 21/12/2026",
      summary: "Serial: XP-Q200: SN-001, SN-002",
      note: null,
    });

    expect(
      formatOrderHistoryEntry(
        {
          kind: "serials",
          status: "confirmed",
          note: null,
          amount: null,
          userEmail: "sales@example.com",
          at: AT,
        },
        "VND",
      ).summary,
    ).toBe("Serial: Cập nhật số serial.");
  });
});
