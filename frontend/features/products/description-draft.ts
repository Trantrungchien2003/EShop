import { toSpecs, type SpecRow } from "./spec-rows";

export type DescriptionDraft = {
  vi: string;
  en: string;
  unsupportedNumbers: string[];
};

export function buildDraftRequest(form: FormData, rows: SpecRow[]) {
  return {
    sku: String(form.get("sku") ?? ""),
    brandId: Number(form.get("brandId")),
    categoryId: Number(form.get("categoryId")),
    isQuoteOnly: form.has("isQuoteOnly"),
    warrantyMonths: Number(form.get("warrantyMonths")),
    specs: toSpecs(rows),
    vi: { name: String(form.get("vi.name") ?? "") },
    en: { name: String(form.get("en.name") ?? "") },
  };
}

export function draftError(status: number, fields: string[] = []) {
  if (status === 429)
    return "Bạn đã tạo nhiều bản nháp liên tiếp. Hãy đợi một phút.";
  if (status === 400) {
    const labels: Record<string, string> = {
      sku: "mã sản phẩm (SKU)",
      brandid: "thương hiệu",
      categoryid: "danh mục",
      warrantymonths: "thời hạn bảo hành",
      specs: "thông số kỹ thuật",
      vi: "tên tiếng Việt",
      en: "tên tiếng Anh",
      isquoteonly: "lựa chọn chỉ báo giá",
    };
    const invalid = fields
      .map(
        (field) =>
          labels[field.replace(/^\$\./, "").split(".")[0].toLowerCase()],
      )
      .filter(Boolean);
    return invalid.length
      ? `Hãy kiểm tra lại ${[...new Set(invalid)].join(", ")}.`
      : "Thông tin sản phẩm chưa hợp lệ. Hãy kiểm tra lại.";
  }
  return "Trợ lý AI đang không dùng được. Hãy viết mô tả bằng tay hoặc thử lại sau.";
}

export function draftWarning(numbers: string[]) {
  return numbers.length
    ? `Các số sau không có trong dữ liệu sản phẩm, hãy kiểm tra: ${numbers.join(", ")}`
    : null;
}
