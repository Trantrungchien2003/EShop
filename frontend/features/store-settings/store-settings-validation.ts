import { getSaveErrorMessage, type SaveResult } from "@/lib/api/save-to-api";

import type { AdminStoreSettings } from "./types";
import { findVietnameseBankByBin } from "./vietnamese-banks";

export type StoreSettingsFormValues = {
  storeName: string;
  addressVi: string;
  addressEn: string;
  phone: string;
  zaloPhone: string;
  whatsAppPhone: string;
  email: string;
  taxCode: string;
  notificationEmail: string;
  bankBin: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountName: string;
};

export type StoreSettingsFieldName =
  | "storeName"
  | "addressVi"
  | "addressEn"
  | "phone"
  | "zaloPhone"
  | "whatsAppPhone"
  | "email"
  | "taxCode"
  | "bankBin"
  | "bankAccountNumber"
  | "bankAccountName"
  | "notificationEmail";

export type StoreSettingsFieldErrors = Partial<
  Record<StoreSettingsFieldName, string>
>;

export const STORE_SETTINGS_FIELD_ORDER: readonly StoreSettingsFieldName[] = [
  "storeName",
  "addressVi",
  "addressEn",
  "phone",
  "zaloPhone",
  "whatsAppPhone",
  "email",
  "taxCode",
  "bankBin",
  "bankAccountNumber",
  "bankAccountName",
  "notificationEmail",
];

const FIELD_SET = new Set<string>(STORE_SETTINGS_FIELD_ORDER);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function toFormValues(
  settings: AdminStoreSettings,
): StoreSettingsFormValues {
  const bankBin = settings.bankBin ?? "";
  const matchedBank = findVietnameseBankByBin(bankBin);

  return {
    storeName: settings.storeName ?? "",
    addressVi: settings.addressVi ?? "",
    addressEn: settings.addressEn ?? "",
    phone: settings.phone ?? "",
    zaloPhone: settings.zaloPhone ?? "",
    whatsAppPhone: settings.whatsAppPhone ?? "",
    email: settings.email ?? "",
    taxCode: settings.taxCode ?? "",
    notificationEmail: settings.notificationEmail ?? "",
    bankBin,
    bankName: matchedBank?.name ?? settings.bankName ?? "",
    bankAccountNumber: settings.bankAccountNumber ?? "",
    bankAccountName: settings.bankAccountName ?? "",
  };
}

function trimOrNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function buildStoreSettingsPayload(
  values: StoreSettingsFormValues,
): AdminStoreSettings {
  const bankBin = trimOrNull(values.bankBin);
  const matchedBank = findVietnameseBankByBin(bankBin);
  const bankName = bankBin
    ? (matchedBank?.name ?? trimOrNull(values.bankName))
    : null;

  return {
    storeName: trimOrNull(values.storeName),
    addressVi: trimOrNull(values.addressVi),
    addressEn: trimOrNull(values.addressEn),
    phone: trimOrNull(values.phone),
    zaloPhone: trimOrNull(values.zaloPhone),
    whatsAppPhone: trimOrNull(values.whatsAppPhone),
    email: trimOrNull(values.email),
    taxCode: trimOrNull(values.taxCode),
    notificationEmail: trimOrNull(values.notificationEmail),
    bankBin,
    bankName,
    bankAccountNumber: trimOrNull(values.bankAccountNumber),
    bankAccountName: trimOrNull(values.bankAccountName),
  };
}

/** Validates admin store settings before PUT /api/admin/store, including all-or-nothing bank fields. */
export function validateStoreSettings(
  values: StoreSettingsFormValues,
): StoreSettingsFieldErrors {
  const errors: StoreSettingsFieldErrors = {};

  const email = values.email.trim();
  if (email && !EMAIL_PATTERN.test(email)) {
    errors.email = "Email liên hệ chưa đúng định dạng.";
  }

  const notificationEmail = values.notificationEmail.trim();
  if (notificationEmail && !EMAIL_PATTERN.test(notificationEmail)) {
    errors.notificationEmail = "Email nhận thông báo chưa đúng định dạng.";
  }

  const hasBankBin = values.bankBin.trim().length > 0;
  const hasBankName = values.bankName.trim().length > 0;
  const hasBankAccountNumber = values.bankAccountNumber.trim().length > 0;
  const hasBankAccountName = values.bankAccountName.trim().length > 0;

  const hasAnyBankField =
    hasBankBin || hasBankName || hasBankAccountNumber || hasBankAccountName;

  if (hasAnyBankField) {
    if (!hasBankBin || !hasBankName) {
      errors.bankBin = "Vui lòng chọn ngân hàng.";
    }
    if (!hasBankAccountNumber) {
      errors.bankAccountNumber = "Vui lòng nhập số tài khoản.";
    }
    if (!hasBankAccountName) {
      errors.bankAccountName = "Vui lòng nhập tên chủ tài khoản.";
    }
  }

  return errors;
}

function normalizeErrorKey(rawKey: string): string {
  if (!rawKey) return rawKey;
  return rawKey[0].toLowerCase() + rawKey.slice(1);
}

/** Maps a failed PUT /api/admin/store result into per-field and general error messages. */
export function readStoreSettingsSaveErrors(result: SaveResult): {
  general: string | null;
  fields: StoreSettingsFieldErrors;
} {
  if (result.status === "saved") {
    return { general: null, fields: {} };
  }

  const general = getSaveErrorMessage(result);
  if (result.status !== "invalid") {
    return { general, fields: {} };
  }

  const fields: StoreSettingsFieldErrors = {};
  for (const [rawKey, messages] of Object.entries(result.errors)) {
    const message = messages.find((entry) => entry.trim().length > 0);
    if (!message) continue;

    const key = normalizeErrorKey(rawKey);
    if (key === "bankName") {
      if (!fields.bankBin) {
        fields.bankBin = message;
      }
      continue;
    }

    if (FIELD_SET.has(key)) {
      const fieldName = key as StoreSettingsFieldName;
      if (!fields[fieldName]) {
        fields[fieldName] = message;
      }
    }
  }

  return { general, fields };
}
