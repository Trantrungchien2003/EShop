import { describe, expect, it } from "vitest";

import { canOpen, getMenuItems, MENU_ITEMS } from "./menu-items";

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
    expect(getMenuItems(["Sales"]).map((item) => item.href)).toEqual([
      "/admin",
      "/admin/orders",
      "/admin/leads",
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

  it("checks access to orders and leads via canOpen", () => {
    const orders = MENU_ITEMS.find((item) => item.href === "/admin/orders");
    const leads = MENU_ITEMS.find((item) => item.href === "/admin/leads");
    expect(orders).toBeDefined();
    expect(leads).toBeDefined();
    if (!orders || !leads) return;

    expect(canOpen(orders, ["Sales"])).toBe(true);
    expect(canOpen(orders, ["Administrator"])).toBe(true);
    expect(canOpen(orders, ["Warehouse"])).toBe(false);

    expect(canOpen(leads, ["Sales"])).toBe(true);
    expect(canOpen(leads, ["Administrator"])).toBe(true);
    expect(canOpen(leads, ["Warehouse"])).toBe(false);
  });
});
