import { describe, expect, it } from "vitest";

import {
  getChatCurrencyLabel,
  getChatLanguageLabel,
  getHandoffReasonLabel,
} from "./chat-labels";

describe("chat-labels", () => {
  it("maps every handoff reason to its Vietnamese label and empty values to an em dash", () => {
    expect(getHandoffReasonLabel("quote")).toBe("Báo giá");
    expect(getHandoffReasonLabel("discount")).toBe("Chiết khấu");
    expect(getHandoffReasonLabel("bulkOrder")).toBe("Đơn số lượng lớn");
    expect(getHandoffReasonLabel("international")).toBe("Giao nước ngoài");
    expect(getHandoffReasonLabel("complaint")).toBe("Khiếu nại");
    expect(getHandoffReasonLabel("technical")).toBe("Kỹ thuật");
    expect(getHandoffReasonLabel("other")).toBe("Khác");
    expect(getHandoffReasonLabel(null)).toBe("—");
    expect(getHandoffReasonLabel("   ")).toBe("—");
    expect(getHandoffReasonLabel("custom")).toBe("custom");
  });

  it("formats language and currency labels", () => {
    expect(getChatLanguageLabel("vi")).toBe("Tiếng Việt");
    expect(getChatLanguageLabel("en")).toBe("Tiếng Anh");
    expect(getChatLanguageLabel("fr")).toBe("fr");

    expect(getChatCurrencyLabel("vnd")).toBe("VND");
    expect(getChatCurrencyLabel("usd")).toBe("USD");
  });
});
