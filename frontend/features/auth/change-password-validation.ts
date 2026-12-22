import type { ChangePasswordResult } from "./api/auth-api";

export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 128;

export type ChangePasswordValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export type ChangePasswordFieldName =
  "currentPassword" | "newPassword" | "confirmPassword";

export type ChangePasswordFieldErrors = Partial<
  Record<ChangePasswordFieldName, string>
>;

export const CHANGE_PASSWORD_FIELD_ORDER: readonly ChangePasswordFieldName[] = [
  "currentPassword",
  "newPassword",
  "confirmPassword",
];

/** Validates the change-password form in the browser before calling PUT /api/auth/password. */
export function validateChangePassword(
  values: ChangePasswordValues,
): ChangePasswordFieldErrors {
  const errors: ChangePasswordFieldErrors = {};

  if (values.currentPassword.length === 0) {
    errors.currentPassword = "Vui lòng nhập mật khẩu hiện tại.";
  }

  if (values.newPassword.length < MIN_PASSWORD_LENGTH) {
    errors.newPassword = `Mật khẩu mới phải có ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`;
  } else if (values.newPassword.length > MAX_PASSWORD_LENGTH) {
    errors.newPassword = `Mật khẩu mới tối đa ${MAX_PASSWORD_LENGTH} ký tự.`;
  } else if (
    values.currentPassword.length > 0 &&
    values.newPassword === values.currentPassword
  ) {
    errors.newPassword = "Mật khẩu mới phải khác mật khẩu hiện tại.";
  }

  if (values.confirmPassword.length === 0) {
    errors.confirmPassword = "Vui lòng nhập lại mật khẩu mới.";
  } else if (values.confirmPassword !== values.newPassword) {
    errors.confirmPassword = "Mật khẩu nhập lại chưa khớp.";
  }

  return errors;
}

function normalizeErrorKey(rawKey: string): string {
  if (!rawKey) return rawKey;
  return rawKey[0].toLowerCase() + rawKey.slice(1);
}

function mapNewPasswordCode(codes: string[]): string {
  if (codes.some((code) => code.toLowerCase().includes("tooshort"))) {
    return `Mật khẩu mới phải có ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`;
  }
  if (codes.some((code) => code.toLowerCase().includes("samepassword"))) {
    return "Mật khẩu mới phải khác mật khẩu hiện tại.";
  }
  return "Mật khẩu mới chưa đủ mạnh. Vui lòng chọn mật khẩu khác.";
}

/** Maps a failed PUT /api/auth/password result into Vietnamese field and general error messages. */
export function readChangePasswordErrors(result: ChangePasswordResult): {
  general: string | null;
  fields: ChangePasswordFieldErrors;
} {
  if (result.status === "saved") {
    return { general: null, fields: {} };
  }

  if (result.status === "signedOut") {
    return {
      general: "Phiên đăng nhập đã hết. Hãy đăng nhập lại rồi thử lại.",
      fields: {},
    };
  }

  if (result.status === "forbidden") {
    return {
      general: "Bạn không có quyền thực hiện việc này.",
      fields: {},
    };
  }

  if (result.status === "tooManyAttempts") {
    return {
      general: "Bạn đã thử quá nhiều lần. Vui lòng đợi một phút rồi thử lại.",
      fields: {},
    };
  }

  if (result.status !== "invalid") {
    return {
      general: "Chưa đổi được mật khẩu. Vui lòng thử lại sau.",
      fields: {},
    };
  }

  const fields: ChangePasswordFieldErrors = {};
  for (const [rawKey, codes] of Object.entries(result.errors)) {
    const key = normalizeErrorKey(rawKey);
    if (key === "currentPassword") {
      fields.currentPassword = "Mật khẩu hiện tại không đúng.";
    } else if (key === "newPassword") {
      fields.newPassword = mapNewPasswordCode(codes);
    }
  }

  return {
    general:
      Object.keys(fields).length > 0
        ? null
        : "Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.",
    fields,
  };
}
