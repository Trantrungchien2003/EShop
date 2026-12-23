import { describe, expect, it } from "vitest";

import {
  buildDraftRequest,
  draftError,
  draftWarning,
} from "./description-draft";

describe("buildDraftRequest", () => {
  it("uses current product facts and omits descriptions, prices and unrelated fields", () => {
    const form = new FormData();
    for (const [key, value] of Object.entries({
      sku: "TM-80",
      categoryId: "9",
      brandId: "7",
      warrantyMonths: "12",
      isQuoteOnly: "on",
      "vi.name": "Máy in",
      "en.name": "Printer",
      priceVnd: "123",
      stock: "4",
      "vi.description": "Không gửi",
      "en.slug": "printer",
    }))
      form.set(key, value);
    expect(
      buildDraftRequest(form, [
        { rowId: 1, key: "connectivity", values: "USB, LAN" },
      ]),
    ).toEqual({
      sku: "TM-80",
      categoryId: 9,
      brandId: 7,
      warrantyMonths: 12,
      isQuoteOnly: true,
      vi: { name: "Máy in" },
      en: { name: "Printer" },
      specs: { connectivity: ["USB", "LAN"] },
    });
    form.delete("isQuoteOnly");
    form.set("vi.name", "Máy in nhiệt");
    expect(buildDraftRequest(form, [])).toMatchObject({
      vi: { name: "Máy in nhiệt" },
      isQuoteOnly: false,
      specs: {},
    });
  });
});

describe("draft messages", () => {
  it("explains each failure in Vietnamese", () => {
    expect(draftError(400, ["BrandId", "Vi.Name", "specs.paperWidth"])).toBe(
      "Hãy kiểm tra lại thương hiệu, tên tiếng Việt, thông số kỹ thuật.",
    );
    expect(draftError(400)).toBe(
      "Thông tin sản phẩm chưa hợp lệ. Hãy kiểm tra lại.",
    );
    expect(draftError(429)).toBe(
      "Bạn đã tạo nhiều bản nháp liên tiếp. Hãy đợi một phút.",
    );
    expect(draftError(503)).toBe(
      "Trợ lý AI đang không dùng được. Hãy viết mô tả bằng tay hoặc thử lại sau.",
    );
  });

  it("lists unsupported numbers only when present", () => {
    expect(draftWarning([])).toBeNull();
    expect(draftWarning(["3.5", "1,5"])).toBe(
      "Các số sau không có trong dữ liệu sản phẩm, hãy kiểm tra: 3.5, 1,5",
    );
  });
});
