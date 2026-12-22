import { describe, expect, it } from "vitest";

import {
  readChangePasswordErrors,
  validateChangePassword,
} from "./change-password-validation";

describe("validateChangePassword", () => {
  it("accepts valid distinct passwords with at least 12 characters", () => {
    expect(
      validateChangePassword({
        currentPassword: "old-password-123",
        newPassword: "new-password-456",
        confirmPassword: "new-password-456",
      }),
    ).toEqual({});
  });

  it("rejects empty fields, short new password, and mismatched confirmation", () => {
    expect(
      validateChangePassword({
        currentPassword: "",
        newPassword: "short",
        confirmPassword: "other",
      }),
    ).toEqual({
      currentPassword: "Vui lòng nhập mật khẩu hiện tại.",
      newPassword: "Mật khẩu mới phải có ít nhất 12 ký tự.",
      confirmPassword: "Mật khẩu nhập lại chưa khớp.",
    });
  });

  it("rejects new password identical to current password", () => {
    expect(
      validateChangePassword({
        currentPassword: "same-password-123",
        newPassword: "same-password-123",
        confirmPassword: "same-password-123",
      }),
    ).toEqual({
      newPassword: "Mật khẩu mới phải khác mật khẩu hiện tại.",
    });
  });

  it("rejects empty confirmPassword when newPassword is valid", () => {
    expect(
      validateChangePassword({
        currentPassword: "old-password-123",
        newPassword: "new-password-456",
        confirmPassword: "",
      }),
    ).toEqual({
      confirmPassword: "Vui lòng nhập lại mật khẩu mới.",
    });
  });

  it("rejects newPassword longer than 128 characters", () => {
    const longPassword = "a".repeat(129);
    expect(
      validateChangePassword({
        currentPassword: "old-password-123",
        newPassword: longPassword,
        confirmPassword: longPassword,
      }),
    ).toEqual({
      newPassword: "Mật khẩu mới tối đa 128 ký tự.",
    });
  });
});

describe("readChangePasswordErrors", () => {
  it("returns empty errors for saved result", () => {
    expect(readChangePasswordErrors({ status: "saved" })).toEqual({
      general: null,
      fields: {},
    });
  });

  it("maps wrong current password and tooShort new password codes", () => {
    expect(
      readChangePasswordErrors({
        status: "invalid",
        errors: {
          currentPassword: ["wrongPassword"],
          newPassword: ["tooShort"],
        },
      }),
    ).toEqual({
      general: null,
      fields: {
        currentPassword: "Mật khẩu hiện tại không đúng.",
        newPassword: "Mật khẩu mới phải có ít nhất 12 ký tự.",
      },
    });
  });

  it("maps samePassword and unknown newPassword codes", () => {
    expect(
      readChangePasswordErrors({
        status: "invalid",
        errors: { newPassword: ["samePassword"] },
      }),
    ).toEqual({
      general: null,
      fields: {
        newPassword: "Mật khẩu mới phải khác mật khẩu hiện tại.",
      },
    });

    expect(
      readChangePasswordErrors({
        status: "invalid",
        errors: { newPassword: ["tooWeak"] },
      }),
    ).toEqual({
      general: null,
      fields: {
        newPassword: "Mật khẩu mới chưa đủ mạnh. Vui lòng chọn mật khẩu khác.",
      },
    });
  });

  it("maps signedOut, forbidden, tooManyAttempts, and failed", () => {
    expect(readChangePasswordErrors({ status: "signedOut" }).general).toContain(
      "Phiên đăng nhập",
    );
    expect(readChangePasswordErrors({ status: "forbidden" }).general).toContain(
      "không có quyền",
    );
    expect(
      readChangePasswordErrors({ status: "tooManyAttempts" }).general,
    ).toContain("quá nhiều lần");
    expect(readChangePasswordErrors({ status: "failed" }).general).toContain(
      "Chưa đổi được mật khẩu",
    );
  });
});
