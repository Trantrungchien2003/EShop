import { describe, expect, it } from "vitest";

import { getMenuItems } from "./menu-items";

const labelsFor = (roles: Parameters<typeof getMenuItems>[0]) =>
  getMenuItems(roles).map((item) => item.label);

describe("getMenuItems", () => {
  it("shows all 8 items to Administrator", () => {
    expect(labelsFor(["Administrator"])).toEqual([
      "Tổng quan",
      "Đơn hàng",
      "Yêu cầu báo giá",
      "Sản phẩm",
      "Danh mục",
      "Thương hiệu",
      "Khuyến mãi",
      "Thông tin cửa hàng",
    ]);
  });

  it("shows dashboard, orders, and leads to Sales", () => {
    expect(labelsFor(["Sales"])).toEqual([
      "Tổng quan",
      "Đơn hàng",
      "Yêu cầu báo giá",
    ]);
  });

  it("shows only dashboard to Warehouse", () => {
    expect(labelsFor(["Warehouse"])).toEqual(["Tổng quan"]);
  });

  it("shows no items when user has no role", () => {
    expect(labelsFor([])).toEqual([]);
  });

  it("combines items for someone with both Sales and Warehouse", () => {
    expect(labelsFor(["Sales", "Warehouse"])).toEqual([
      "Tổng quan",
      "Đơn hàng",
      "Yêu cầu báo giá",
    ]);
  });
});
