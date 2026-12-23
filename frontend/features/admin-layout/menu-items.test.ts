import { describe, expect, it } from "vitest";

import { canOpen, getMenuItems, MENU_ITEMS } from "./menu-items";

const labelsFor = (roles: Parameters<typeof getMenuItems>[0]) =>
  getMenuItems(roles).map((item) => item.label);

describe("getMenuItems", () => {
  it("shows all 13 items to Administrator", () => {
    expect(labelsFor(["Administrator"])).toEqual([
      "Tổng quan",
      "Đơn hàng",
      "Yêu cầu báo giá",
      "Trợ lý AI",
      "Sản phẩm",
      "Kho hàng",
      "Danh mục",
      "Thương hiệu",
      "Khuyến mãi",
      "Báo cáo",
      "Nhân viên",
      "Thông tin cửa hàng",
      "Tài khoản của tôi",
    ]);
  });

  it("shows dashboard, orders, leads, chats, and account to Sales", () => {
    expect(labelsFor(["Sales"])).toEqual([
      "Tổng quan",
      "Đơn hàng",
      "Yêu cầu báo giá",
      "Trợ lý AI",
      "Tài khoản của tôi",
    ]);
    expect(getMenuItems(["Sales"]).map((item) => item.href)).toEqual([
      "/admin",
      "/admin/orders",
      "/admin/leads",
      "/admin/chats",
      "/admin/account",
    ]);
  });

  it("shows dashboard, stock, and account to Warehouse", () => {
    expect(labelsFor(["Warehouse"])).toEqual([
      "Tổng quan",
      "Kho hàng",
      "Tài khoản của tôi",
    ]);
    expect(getMenuItems(["Warehouse"]).map((item) => item.href)).toEqual([
      "/admin",
      "/admin/stock",
      "/admin/account",
    ]);
  });

  it("shows no items when user has no role", () => {
    expect(labelsFor([])).toEqual([]);
  });

  it("combines items for someone with both Sales and Warehouse", () => {
    expect(labelsFor(["Sales", "Warehouse"])).toEqual([
      "Tổng quan",
      "Đơn hàng",
      "Yêu cầu báo giá",
      "Trợ lý AI",
      "Kho hàng",
      "Tài khoản của tôi",
    ]);
  });

  it("checks access to orders, leads, chats, stock, reports, staff, and account via canOpen", () => {
    const orders = MENU_ITEMS.find((item) => item.href === "/admin/orders");
    const leads = MENU_ITEMS.find((item) => item.href === "/admin/leads");
    const chats = MENU_ITEMS.find((item) => item.href === "/admin/chats");
    const stock = MENU_ITEMS.find((item) => item.href === "/admin/stock");
    const reports = MENU_ITEMS.find((item) => item.href === "/admin/reports");
    const staff = MENU_ITEMS.find((item) => item.href === "/admin/staff");
    const account = MENU_ITEMS.find((item) => item.href === "/admin/account");
    expect(orders).toBeDefined();
    expect(leads).toBeDefined();
    expect(chats).toBeDefined();
    expect(stock).toBeDefined();
    expect(reports).toBeDefined();
    expect(staff).toBeDefined();
    expect(account).toBeDefined();
    if (
      !orders ||
      !leads ||
      !chats ||
      !stock ||
      !reports ||
      !staff ||
      !account
    ) {
      return;
    }

    expect(canOpen(orders, ["Sales"])).toBe(true);
    expect(canOpen(orders, ["Administrator"])).toBe(true);
    expect(canOpen(orders, ["Warehouse"])).toBe(false);

    expect(canOpen(leads, ["Sales"])).toBe(true);
    expect(canOpen(leads, ["Administrator"])).toBe(true);
    expect(canOpen(leads, ["Warehouse"])).toBe(false);

    expect(canOpen(chats, ["Sales"])).toBe(true);
    expect(canOpen(chats, ["Administrator"])).toBe(true);
    expect(canOpen(chats, ["Warehouse"])).toBe(false);

    expect(canOpen(stock, ["Warehouse"])).toBe(true);
    expect(canOpen(stock, ["Administrator"])).toBe(true);
    expect(canOpen(stock, ["Sales"])).toBe(false);
    expect(canOpen(stock, [])).toBe(false);

    expect(canOpen(reports, ["Administrator"])).toBe(true);
    expect(canOpen(reports, ["Sales"])).toBe(false);
    expect(canOpen(reports, ["Warehouse"])).toBe(false);

    expect(canOpen(staff, ["Administrator"])).toBe(true);
    expect(canOpen(staff, ["Sales"])).toBe(false);
    expect(canOpen(staff, ["Warehouse"])).toBe(false);

    expect(canOpen(account, ["Administrator"])).toBe(true);
    expect(canOpen(account, ["Sales"])).toBe(true);
    expect(canOpen(account, ["Warehouse"])).toBe(true);
    expect(canOpen(account, [])).toBe(false);
  });
});
