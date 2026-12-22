import { describe, expect, it } from "vitest";

import {
  ORDER_OUTDATED_MESSAGE,
  readOrderActionErrors,
} from "./order-messages";

describe("readOrderActionErrors", () => {
  it("returns empty state when saved", () => {
    expect(readOrderActionErrors({ status: "saved" })).toEqual({
      general: null,
      outdated: false,
      insufficientStock: [],
      fields: {},
    });
  });

  it("flags outdated version (412) with the required message", () => {
    expect(readOrderActionErrors({ status: "outdated" })).toEqual({
      general: `${ORDER_OUTDATED_MESSAGE}.`,
      outdated: true,
      insufficientStock: [],
      fields: {},
    });
  });

  it("returns insufficient stock items on 409 notEnoughStock", () => {
    const items = [
      {
        productId: 5,
        sku: "XP-Q200",
        name: "Máy in hóa đơn",
        quantity: 3,
        stock: 1,
      },
    ];

    expect(readOrderActionErrors({ status: "notEnoughStock", items })).toEqual({
      general: "Không đủ tồn kho để xác nhận đơn hàng.",
      outdated: false,
      insufficientStock: items,
      fields: {},
    });
  });

  it("maps 400 validation errors by field name", () => {
    const result = readOrderActionErrors({
      status: "invalid",
      errors: {
        shippingFee: ["Must be >= 0"],
        note: ["Required"],
      },
    });

    expect(result.outdated).toBe(false);
    expect(result.fields.shippingFee).toBeTruthy();
    expect(result.fields.note).toBeTruthy();
  });

  it("maps status and isPaid errors to general and field messages", () => {
    const statusResult = readOrderActionErrors({
      status: "invalid",
      errors: { status: ["Invalid transition"] },
    });
    expect(statusResult.fields.status).toBe(statusResult.general);

    const paymentResult = readOrderActionErrors({
      status: "invalid",
      errors: { isPaid: ["Cannot mark cancelled order paid"] },
    });
    expect(paymentResult.fields.isPaid).toBe(paymentResult.general);
  });
});
