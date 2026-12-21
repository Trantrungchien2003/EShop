import { describe, expect, it } from "vitest";

import {
  buildStoreSettingsPayload,
  readStoreSettingsSaveErrors,
  toFormValues,
  validateStoreSettings,
} from "./store-settings-validation";
import { EMPTY_ADMIN_STORE_SETTINGS } from "./types";
import { findVietnameseBankByBin, VIETNAMESE_BANKS } from "./vietnamese-banks";

describe("VIETNAMESE_BANKS", () => {
  it("contains all 29 banks with unique 6-digit BINs and unique names", () => {
    expect(VIETNAMESE_BANKS).toHaveLength(29);
    expect(new Set(VIETNAMESE_BANKS.map((bank) => bank.bin)).size).toBe(29);
    expect(new Set(VIETNAMESE_BANKS.map((bank) => bank.name)).size).toBe(29);

    for (const bank of VIETNAMESE_BANKS) {
      expect(bank.bin).toMatch(/^9704\d{2}$/);
    }

    expect(findVietnameseBankByBin("970436")).toEqual({
      name: "Vietcombank",
      bin: "970436",
    });
    expect(findVietnameseBankByBin("970424")).toEqual({
      name: "Shinhan Bank",
      bin: "970424",
    });
    expect(findVietnameseBankByBin("000000")).toBeUndefined();
  });
});

describe("validateStoreSettings", () => {
  it("allows all bank fields to be empty or all bank fields to be set", () => {
    const empty = toFormValues(EMPTY_ADMIN_STORE_SETTINGS);
    expect(validateStoreSettings(empty)).toEqual({});

    const complete = {
      ...empty,
      bankBin: "970436",
      bankName: "Vietcombank",
      bankAccountNumber: "0123456789",
      bankAccountName: "CONG TY TNHH ESHOP",
    };
    expect(validateStoreSettings(complete)).toEqual({});
  });

  it("reports an error on each missing bank field when only some are entered", () => {
    const empty = toFormValues(EMPTY_ADMIN_STORE_SETTINGS);

    expect(
      validateStoreSettings({
        ...empty,
        bankBin: "970436",
        bankName: "Vietcombank",
      }),
    ).toEqual({
      bankAccountNumber: "Vui lòng nhập số tài khoản.",
      bankAccountName: "Vui lòng nhập tên chủ tài khoản.",
    });

    expect(
      validateStoreSettings({
        ...empty,
        bankAccountNumber: "0123456789",
      }),
    ).toEqual({
      bankBin: "Vui lòng chọn ngân hàng.",
      bankAccountName: "Vui lòng nhập tên chủ tài khoản.",
    });
  });

  it("builds a clean payload with null for blank fields and maps server 400 errors", () => {
    const payload = buildStoreSettingsPayload({
      ...toFormValues(EMPTY_ADMIN_STORE_SETTINGS),
      storeName: "  EShop  ",
      bankBin: "970407",
      bankName: "",
      bankAccountNumber: " 19031234567890 ",
      bankAccountName: " NGUYEN VAN A ",
    });

    expect(payload.storeName).toBe("EShop");
    expect(payload.addressVi).toBeNull();
    expect(payload.bankBin).toBe("970407");
    expect(payload.bankName).toBe("Techcombank");
    expect(payload.bankAccountNumber).toBe("19031234567890");
    expect(payload.bankAccountName).toBe("NGUYEN VAN A");

    const mapped = readStoreSettingsSaveErrors({
      status: "invalid",
      fields: ["bankName", "bankAccountNumber", "notificationEmail"],
      errors: {
        bankName: ["Thiếu tên ngân hàng."],
        bankAccountNumber: ["Số tài khoản không hợp lệ."],
        notificationEmail: ["Email không hợp lệ."],
      },
    });

    expect(mapped.fields).toEqual({
      bankBin: "Thiếu tên ngân hàng.",
      bankAccountNumber: "Số tài khoản không hợp lệ.",
      notificationEmail: "Email không hợp lệ.",
    });
    expect(mapped.general).toBe(
      "Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.",
    );
  });
});
