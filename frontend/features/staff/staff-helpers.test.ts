import { describe, expect, it } from "vitest";

import {
  formatStaffStatus,
  getStaffConfirmationCopy,
  getStaffRoleLabel,
  readCreateStaffErrors,
  readStaffActionError,
  validateCreateStaff,
} from "./staff-helpers";

describe("formatStaffStatus", () => {
  it("formats unlocked accounts as active", () => {
    expect(formatStaffStatus({ isLocked: false, lockedUntil: null })).toBe(
      "Đang hoạt động",
    );
  });

  it("formats locked accounts in Vietnam time", () => {
    expect(
      formatStaffStatus({
        isLocked: true,
        lockedUntil: "2026-12-22T02:30:00Z",
      }),
    ).toBe("Đã khóa đến 09:30 22/12/2026");
  });

  it("falls back when lockedUntil is missing", () => {
    expect(formatStaffStatus({ isLocked: true, lockedUntil: null })).toBe(
      "Đã khóa",
    );
  });
});

describe("getStaffRoleLabel", () => {
  it("returns Vietnamese labels for each role", () => {
    expect(getStaffRoleLabel("Administrator")).toBe("Quản trị viên");
    expect(getStaffRoleLabel("Sales")).toBe("Bán hàng");
    expect(getStaffRoleLabel("Warehouse")).toBe("Kho");
  });
});

describe("validateCreateStaff", () => {
  it("accepts valid email and staff role", () => {
    expect(
      validateCreateStaff({ email: "  nhanvien@eshop.vn ", role: "Sales" }),
    ).toEqual({});
  });

  it("rejects empty email, malformed email, and unknown role", () => {
    expect(validateCreateStaff({ email: "   ", role: "Owner" })).toEqual({
      email: "Vui lòng nhập email.",
      role: "Vui lòng chọn vai trò hợp lệ.",
    });

    expect(
      validateCreateStaff({ email: "khong-hop-le", role: "Warehouse" }),
    ).toEqual({
      email: "Email chưa đúng định dạng.",
    });
  });
});

describe("readCreateStaffErrors", () => {
  it("maps duplicate email conflict to email field error", () => {
    expect(
      readCreateStaffErrors({ status: "duplicate", fields: ["email"] }),
    ).toEqual({
      general: null,
      fields: { email: "Email này đã được sử dụng." },
    });
  });

  it("maps 400 field errors to Vietnamese messages", () => {
    expect(
      readCreateStaffErrors({
        status: "invalid",
        errors: { email: ["Invalid"], role: ["Invalid"] },
      }),
    ).toEqual({
      general: null,
      fields: {
        email: "Email chưa đúng định dạng.",
        role: "Vui lòng chọn vai trò hợp lệ.",
      },
    });
  });
});

describe("readStaffActionError", () => {
  it("maps 409 lastAdministrator to a clear Vietnamese message", () => {
    expect(readStaffActionError({ status: "lastAdministrator" })).toContain(
      "quản trị viên cuối cùng",
    );
  });

  it("maps invalid, notFound, signedOut, forbidden, and failed", () => {
    expect(
      readStaffActionError({ status: "saved", data: undefined }),
    ).toBeNull();
    expect(
      readStaffActionError({ status: "invalid", errors: { id: ["self"] } }),
    ).toContain("chính bạn");
    expect(readStaffActionError({ status: "notFound" })).toContain(
      "không còn tồn tại",
    );
    expect(readStaffActionError({ status: "signedOut" })).toContain(
      "Phiên đăng nhập",
    );
    expect(readStaffActionError({ status: "forbidden" })).toContain(
      "không có quyền",
    );
    expect(readStaffActionError({ status: "failed" })).toContain(
      "Chưa thực hiện được",
    );
  });
});

describe("getStaffConfirmationCopy", () => {
  it("includes the target email in lock, unlock, and resetPassword prompts", () => {
    const email = "sales@eshop.vn";
    expect(getStaffConfirmationCopy("lock", email).message).toContain(email);
    expect(getStaffConfirmationCopy("unlock", email).message).toContain(email);
    expect(getStaffConfirmationCopy("resetPassword", email).message).toContain(
      email,
    );
  });
});
