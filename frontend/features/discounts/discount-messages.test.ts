import { describe, expect, it } from "vitest";

import { getSaveErrorMessage, type SaveResult } from "@/lib/api/save-to-api";

import { readDiscountSaveErrors } from "./discount-messages";

describe("readDiscountSaveErrors", () => {
  it("returns empty errors when saved", () => {
    expect(readDiscountSaveErrors({ status: "saved" })).toEqual({
      general: null,
      percent: null,
      startAt: null,
      endAt: null,
      productIds: null,
      products: {},
    });
  });

  it("maps all product error codes to Vietnamese", () => {
    const result: SaveResult = {
      status: "invalid",
      fields: ["products.1", "products.2", "products.3", "products.4"],
      errors: {
        "products.1": ["notFound"],
        "products.2": ["quoteOnly"],
        "products.3": ["overlap"],
        "products.4": ["priceTooLow"],
      },
    };

    expect(readDiscountSaveErrors(result)).toEqual({
      general: getSaveErrorMessage(result),
      percent: null,
      startAt: null,
      endAt: null,
      productIds: null,
      products: {
        1: "Sản phẩm không còn tồn tại.",
        2: "Sản phẩm chỉ báo giá, không giảm giá được.",
        3: "Đã có đợt giảm giá khác trùng thời gian.",
        4: "Giá quá thấp, giảm xong không thay đổi.",
      },
    });
  });

  it("maps field errors for startAt, endAt, percent, and productIds", () => {
    const result: SaveResult = {
      status: "invalid",
      fields: ["startAt", "endAt", "percent", "productIds"],
      errors: {
        startAt: ["The start time must not be in the past."],
        endAt: ["The end time must be after the start time."],
        percent: ["Out of range"],
        productIds: ["Select between 1 and 100 products."],
      },
    };

    expect(readDiscountSaveErrors(result)).toEqual({
      general: getSaveErrorMessage(result),
      percent: "Phần trăm giảm phải từ 1 đến 99.",
      startAt: "Giờ bắt đầu không được ở quá khứ.",
      endAt: "Giờ kết thúc phải sau giờ bắt đầu và chưa qua.",
      productIds: "Chọn từ 1 đến 100 sản phẩm.",
      products: {},
    });
  });

  it("maps status error to the general message", () => {
    const result: SaveResult = {
      status: "invalid",
      fields: ["status"],
      errors: {
        status: ["Only a running sale can be ended."],
      },
    };

    expect(readDiscountSaveErrors(result).general).toBe(
      "Đợt giảm giá vừa đổi trạng thái. Hãy tải lại trang.",
    );
  });

  it("falls back to the general message for unknown product codes or fields", () => {
    const result: SaveResult = {
      status: "invalid",
      fields: ["products.9", "unknownField"],
      errors: {
        "products.9": ["somethingNew"],
        unknownField: ["Bad value"],
      },
    };

    expect(readDiscountSaveErrors(result)).toEqual({
      general: getSaveErrorMessage(result),
      percent: null,
      startAt: null,
      endAt: null,
      productIds: null,
      products: {},
    });
  });

  it("delegates non-invalid errors to the general save message", () => {
    const result: SaveResult = { status: "outdated" };
    expect(readDiscountSaveErrors(result)).toEqual({
      general: getSaveErrorMessage(result),
      percent: null,
      startAt: null,
      endAt: null,
      productIds: null,
      products: {},
    });
  });
});
