import type { Role } from "@/lib/auth/roles";
import { formatVietnamTime } from "@/lib/vietnam-time";

import type { StaffActionResult } from "./api/staff-api";
import type { StaffAccount } from "./types";

export const ONE_TIME_PASSWORD_NOTICE =
  "Mật khẩu chỉ hiện một lần. Gửi cho nhân viên qua kênh riêng và nhắc họ đổi mật khẩu.";

export type StaffRoleOption = {
  value: Role;
  label: string;
  description: string;
};

export const STAFF_ROLE_OPTIONS: readonly StaffRoleOption[] = [
  { value: "Administrator", label: "Quản trị viên", description: "toàn quyền" },
  {
    value: "Sales",
    label: "Bán hàng",
    description:
      "đơn hàng, yêu cầu báo giá, khách hàng, đánh giá, hỏi đáp, trợ lý AI, serial và sửa chữa",
  },
  {
    value: "Warehouse",
    label: "Kho",
    description: "kho hàng, serial và sửa chữa",
  },
];

export type CreateStaffValues = {
  email: string;
  role: string;
};

export type CreateStaffFieldErrors = {
  email?: string;
  role?: string;
};

export type StaffConfirmationKind = "lock" | "unlock" | "resetPassword";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_ROLES = new Set<string>(
  STAFF_ROLE_OPTIONS.map((option) => option.value),
);

export function getStaffRoleLabel(role: Role): string {
  return (
    STAFF_ROLE_OPTIONS.find((option) => option.value === role)?.label ?? role
  );
}

/** Formats a staff account's lock status in Vietnamese using Vietnam time. */
export function formatStaffStatus(
  account: Pick<StaffAccount, "isLocked" | "lockedUntil">,
): string {
  if (!account.isLocked) return "Đang hoạt động";
  if (!account.lockedUntil) return "Đã khóa";
  return `Đã khóa đến ${formatVietnamTime(account.lockedUntil)}`;
}

/** Validates the "Thêm nhân viên" form in the browser before calling POST /api/admin/staff. */
export function validateCreateStaff(
  values: CreateStaffValues,
): CreateStaffFieldErrors {
  const errors: CreateStaffFieldErrors = {};
  const email = values.email.trim();

  if (email.length === 0) {
    errors.email = "Vui lòng nhập email.";
  } else if (email.length > 256 || !EMAIL_PATTERN.test(email)) {
    errors.email = "Email chưa đúng định dạng.";
  }

  if (!VALID_ROLES.has(values.role)) {
    errors.role = "Vui lòng chọn vai trò hợp lệ.";
  }

  return errors;
}

function normalizeErrorKey(rawKey: string): string {
  if (!rawKey) return rawKey;
  return rawKey[0].toLowerCase() + rawKey.slice(1);
}

/** Maps a failed POST /api/admin/staff result into Vietnamese field and general error messages. */
export function readCreateStaffErrors<T>(result: StaffActionResult<T>): {
  general: string | null;
  fields: CreateStaffFieldErrors;
} {
  if (result.status === "saved") {
    return { general: null, fields: {} };
  }

  if (result.status === "duplicate") {
    if (result.fields.includes("email")) {
      return {
        general: null,
        fields: { email: "Email này đã được sử dụng." },
      };
    }
    return {
      general: "Email này đã được sử dụng.",
      fields: {},
    };
  }

  if (result.status === "invalid") {
    const fields: CreateStaffFieldErrors = {};
    for (const rawKey of Object.keys(result.errors)) {
      const key = normalizeErrorKey(rawKey);
      if (key === "email") {
        fields.email = "Email chưa đúng định dạng.";
      } else if (key === "role") {
        fields.role = "Vui lòng chọn vai trò hợp lệ.";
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

  return { general: readStaffActionError(result), fields: {} };
}

/** Maps a failed staff action (role change, lock, unlock, reset password) to a Vietnamese message. */
export function readStaffActionError<T>(
  result: StaffActionResult<T>,
): string | null {
  switch (result.status) {
    case "saved":
      return null;
    case "lastAdministrator":
      return "Không thể khóa hoặc đổi vai trò của quản trị viên cuối cùng đang hoạt động.";
    case "invalid":
      return "Không thể thực hiện thao tác này trên tài khoản của chính bạn hoặc dữ liệu chưa hợp lệ.";
    case "notFound":
      return "Tài khoản nhân viên không còn tồn tại.";
    case "signedOut":
      return "Phiên đăng nhập đã hết. Hãy đăng nhập lại rồi thử lại.";
    case "forbidden":
      return "Bạn không có quyền thực hiện việc này.";
    case "duplicate":
    case "failed":
      return "Chưa thực hiện được. Vui lòng thử lại sau.";
  }
}

export function getStaffConfirmationCopy(
  kind: StaffConfirmationKind,
  email: string,
): {
  message: string;
  confirmLabel: string;
  destructive: boolean;
} {
  switch (kind) {
    case "lock":
      return {
        message: `Khóa tài khoản ${email}? Nhân viên này sẽ bị đăng xuất ngay và không thể đăng nhập cho đến khi được mở khóa.`,
        confirmLabel: "Xác nhận khóa",
        destructive: true,
      };
    case "unlock":
      return {
        message: `Mở khóa tài khoản ${email}? Số lần đăng nhập sai cũng sẽ được đặt lại về 0.`,
        confirmLabel: "Xác nhận mở khóa",
        destructive: false,
      };
    case "resetPassword":
      return {
        message: `Đặt lại mật khẩu cho ${email}? Mật khẩu cũ sẽ hết hiệu lực và các phiên đăng nhập hiện tại sẽ bị đăng xuất ngay.`,
        confirmLabel: "Xác nhận đặt lại",
        destructive: true,
      };
  }
}
