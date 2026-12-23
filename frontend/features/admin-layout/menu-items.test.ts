import { describe, expect, it } from "vitest";

import {
  canOpen,
  getActiveMenuHref,
  getMenuItems,
  MENU_ITEMS,
} from "./menu-items";

const labelsFor = (roles: Parameters<typeof getMenuItems>[0]) =>
  getMenuItems(roles).map((item) => item.label);

describe("getMenuItems", () => {
  it("shows all items to Administrator", () => {
    expect(labelsFor(["Administrator"])).toEqual([
      "Tổng quan",
      "Đơn hàng",
      "Đánh giá",
      "Hỏi đáp",
      "Yêu cầu báo giá",
      "Khách hàng",
      "Trợ lý AI",
      "Sản phẩm",
      "Kho hàng",
      "Đơn chờ serial",
      "Tra cứu serial",
      "Sửa chữa",
      "Danh mục",
      "Thương hiệu",
      "Khuyến mãi",
      "Mã giảm giá",
      "Banner",
      "Bài viết",
      "Đại lý",
      "Tài khoản khách",
      "Báo cáo",
      "Nhân viên",
      "Thông tin cửa hàng",
      "Tài khoản của tôi",
    ]);
  });

  it("shows dashboard, orders, leads, chats, serial menus, repairs, and account to Sales", () => {
    expect(labelsFor(["Sales"])).toEqual([
      "Tổng quan",
      "Đơn hàng",
      "Đánh giá",
      "Hỏi đáp",
      "Yêu cầu báo giá",
      "Khách hàng",
      "Trợ lý AI",
      "Đơn chờ serial",
      "Tra cứu serial",
      "Sửa chữa",
      "Tài khoản của tôi",
    ]);
    expect(getMenuItems(["Sales"]).map((item) => item.href)).toEqual([
      "/admin",
      "/admin/orders",
      "/admin/reviews",
      "/admin/questions",
      "/admin/leads",
      "/admin/customers",
      "/admin/chats",
      "/admin/stock/orders",
      "/admin/serials",
      "/admin/repairs",
      "/admin/account",
    ]);
  });

  it("shows dashboard, stock, serial menus, repairs, and account to Warehouse", () => {
    expect(labelsFor(["Warehouse"])).toEqual([
      "Tổng quan",
      "Kho hàng",
      "Đơn chờ serial",
      "Tra cứu serial",
      "Sửa chữa",
      "Tài khoản của tôi",
    ]);
    expect(getMenuItems(["Warehouse"]).map((item) => item.href)).toEqual([
      "/admin",
      "/admin/stock",
      "/admin/stock/orders",
      "/admin/serials",
      "/admin/repairs",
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
      "Đánh giá",
      "Hỏi đáp",
      "Yêu cầu báo giá",
      "Khách hàng",
      "Trợ lý AI",
      "Kho hàng",
      "Đơn chờ serial",
      "Tra cứu serial",
      "Sửa chữa",
      "Tài khoản của tôi",
    ]);
  });

  it("checks access to orders, leads, chats, stock, serials, repairs, reports, staff, and account via canOpen", () => {
    const orders = MENU_ITEMS.find((item) => item.href === "/admin/orders");
    const leads = MENU_ITEMS.find((item) => item.href === "/admin/leads");
    const chats = MENU_ITEMS.find((item) => item.href === "/admin/chats");
    const stock = MENU_ITEMS.find((item) => item.href === "/admin/stock");
    const stockOrders = MENU_ITEMS.find(
      (item) => item.href === "/admin/stock/orders",
    );
    const serials = MENU_ITEMS.find((item) => item.href === "/admin/serials");
    const repairs = MENU_ITEMS.find((item) => item.href === "/admin/repairs");
    const reports = MENU_ITEMS.find((item) => item.href === "/admin/reports");
    const discountCodes = MENU_ITEMS.find(
      (item) => item.href === "/admin/discount-codes",
    );
    const resellers = MENU_ITEMS.find(
      (item) => item.href === "/admin/resellers",
    );
    const staff = MENU_ITEMS.find((item) => item.href === "/admin/staff");
    const account = MENU_ITEMS.find((item) => item.href === "/admin/account");
    expect(orders).toBeDefined();
    expect(leads).toBeDefined();
    expect(chats).toBeDefined();
    expect(stock).toBeDefined();
    expect(stockOrders).toBeDefined();
    expect(serials).toBeDefined();
    expect(repairs).toBeDefined();
    expect(reports).toBeDefined();
    expect(discountCodes).toBeDefined();
    expect(resellers).toBeDefined();
    expect(staff).toBeDefined();
    expect(account).toBeDefined();
    if (
      !orders ||
      !leads ||
      !chats ||
      !stock ||
      !stockOrders ||
      !serials ||
      !repairs ||
      !reports ||
      !discountCodes ||
      !resellers ||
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

    expect(canOpen(stockOrders, ["Sales"])).toBe(true);
    expect(canOpen(stockOrders, ["Warehouse"])).toBe(true);
    expect(canOpen(stockOrders, ["Administrator"])).toBe(true);
    expect(canOpen(stockOrders, [])).toBe(false);

    expect(canOpen(serials, ["Sales"])).toBe(true);
    expect(canOpen(serials, ["Warehouse"])).toBe(true);
    expect(canOpen(serials, ["Administrator"])).toBe(true);
    expect(canOpen(serials, [])).toBe(false);

    expect(canOpen(repairs, ["Sales"])).toBe(true);
    expect(canOpen(repairs, ["Warehouse"])).toBe(true);
    expect(canOpen(repairs, ["Administrator"])).toBe(true);
    expect(canOpen(repairs, [])).toBe(false);

    expect(canOpen(reports, ["Administrator"])).toBe(true);
    expect(canOpen(reports, ["Sales"])).toBe(false);
    expect(canOpen(reports, ["Warehouse"])).toBe(false);

    expect(canOpen(discountCodes, ["Administrator"])).toBe(true);
    expect(canOpen(resellers, ["Administrator"])).toBe(true);
    expect(canOpen(discountCodes, ["Sales"])).toBe(false);
    expect(canOpen(resellers, ["Sales"])).toBe(false);
    expect(canOpen(discountCodes, ["Warehouse"])).toBe(false);
    expect(canOpen(resellers, ["Warehouse"])).toBe(false);

    expect(canOpen(staff, ["Administrator"])).toBe(true);
    expect(canOpen(staff, ["Sales"])).toBe(false);
    expect(canOpen(staff, ["Warehouse"])).toBe(false);

    expect(canOpen(account, ["Administrator"])).toBe(true);
    expect(canOpen(account, ["Sales"])).toBe(true);
    expect(canOpen(account, ["Warehouse"])).toBe(true);
    expect(canOpen(account, [])).toBe(false);
  });
});

describe("getActiveMenuHref", () => {
  it("highlights only /admin/stock/orders when on the pending serial orders route", () => {
    const adminItems = getMenuItems(["Administrator"]);
    const warehouseItems = getMenuItems(["Warehouse"]);
    const salesItems = getMenuItems(["Sales"]);

    expect(getActiveMenuHref("/admin/stock/orders", adminItems)).toBe(
      "/admin/stock/orders",
    );
    expect(getActiveMenuHref("/admin/stock/orders/", warehouseItems)).toBe(
      "/admin/stock/orders",
    );
    expect(getActiveMenuHref("/admin/stock/orders", salesItems)).toBe(
      "/admin/stock/orders",
    );
  });

  it("highlights /admin/stock on the stock list and product stock history routes", () => {
    const warehouseItems = getMenuItems(["Warehouse"]);

    expect(getActiveMenuHref("/admin/stock", warehouseItems)).toBe(
      "/admin/stock",
    );
    expect(getActiveMenuHref("/admin/stock/42", warehouseItems)).toBe(
      "/admin/stock",
    );
  });

  it("highlights /admin/serials, /admin/repairs, and exact /admin routes accurately", () => {
    const adminItems = getMenuItems(["Administrator"]);

    expect(getActiveMenuHref("/admin", adminItems)).toBe("/admin");
    expect(getActiveMenuHref("/admin/serials", adminItems)).toBe(
      "/admin/serials",
    );
    expect(getActiveMenuHref("/admin/repairs", adminItems)).toBe(
      "/admin/repairs",
    );
    expect(getActiveMenuHref("/admin/repairs/7", adminItems)).toBe(
      "/admin/repairs",
    );
    expect(getActiveMenuHref("/admin/orders/15", adminItems)).toBe(
      "/admin/orders",
    );
    expect(getActiveMenuHref("/admin/discount-codes", adminItems)).toBe(
      "/admin/discount-codes",
    );
    expect(getActiveMenuHref("/admin/discount-codes/new", adminItems)).toBe(
      "/admin/discount-codes",
    );
    expect(getActiveMenuHref("/admin/unknown", adminItems)).toBeNull();
  });
});
