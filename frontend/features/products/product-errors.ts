export type ProductFieldErrors = {
  fields: string[];
  tracksSerials: string | null;
  stock: string | null;
};

function normalizeFieldKey(rawKey: string): string {
  if (!rawKey) return rawKey;
  return rawKey[0].toLowerCase() + rawKey.slice(1);
}

/** Maps 400 validation errors from POST/PUT /api/admin/products to normalized field keys and Vietnamese messages. */
export function readProductFieldErrors(
  errors: Record<string, string[]>,
  options: { isNew: boolean; tracksSerials: boolean },
): ProductFieldErrors {
  const fields: string[] = [];
  let tracksSerials: string | null = null;
  let stock: string | null = null;

  for (const rawKey of Object.keys(errors)) {
    const key = normalizeFieldKey(rawKey.replace(/^\$\./, "")).replace(
      /^((?:priceTiers|resellerPrices)\[\d+\]\.)(.+)$/,
      (_, prefix, field) => prefix + normalizeFieldKey(field),
    );
    fields.push(key);

    if (key === "tracksSerials") {
      tracksSerials = options.isNew
        ? "Sản phẩm theo dõi số serial phải có tồn kho ban đầu bằng 0."
        : "Chỉ bật hoặc tắt theo dõi serial khi tồn kho bằng 0, không còn serial trong kho và không có đơn hàng đã xác nhận chứa sản phẩm này.";
    } else if (key === "stock") {
      stock = options.tracksSerials
        ? "Sản phẩm theo dõi số serial chỉ đổi tồn kho qua trang Kho hàng."
        : "Tồn kho phải là số nguyên từ 0 đến 1.000.000.";
    }
  }

  return { fields, tracksSerials, stock };
}

/**
 * The browser already checks the slug's characters and length, so the API refuses a slug of the form
 * only when it is one of ProductSlugs.Reserved, the literal routes under /api/products.
 */
export const RESERVED_SLUG_ERROR =
  "Đường dẫn này dành riêng cho hệ thống. Vui lòng chọn đường dẫn khác.";

/** The message under the slug of one language when the API refused it, or undefined. */
export function readSlugError(
  fields: readonly string[],
  language: "vi" | "en",
): string | undefined {
  const name = `${language}.slug`;
  return fields.some((field) => field.toLowerCase() === name)
    ? RESERVED_SLUG_ERROR
    : undefined;
}
