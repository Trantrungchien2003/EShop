import { getSaveErrorMessage, type SaveResult } from "@/lib/api/save-to-api";

export type DiscountSaveErrors = {
  general: string | null;
  percent: string | null;
  startAt: string | null;
  endAt: string | null;
  productIds: string | null;
  products: Record<number, string>;
};

const PRODUCT_ERROR_MESSAGES: Record<string, string> = {
  notFound: "Sản phẩm không còn tồn tại.",
  quoteOnly: "Sản phẩm chỉ báo giá, không giảm giá được.",
  overlap: "Đã có đợt giảm giá khác trùng thời gian.",
  priceTooLow: "Giá quá thấp, giảm xong không thay đổi.",
};

const FIELD_ERROR_MESSAGES = {
  startAt: "Giờ bắt đầu không được ở quá khứ.",
  endAt: "Giờ kết thúc phải sau giờ bắt đầu và chưa qua.",
  percent: "Phần trăm giảm phải từ 1 đến 99.",
  productIds: "Chọn từ 1 đến 100 sản phẩm.",
  status: "Đợt giảm giá vừa đổi trạng thái. Hãy tải lại trang.",
} as const;

const PRODUCT_KEY_PATTERN = /^products\.([1-9]\d*)$/;

const EMPTY_ERRORS: DiscountSaveErrors = {
  general: null,
  percent: null,
  startAt: null,
  endAt: null,
  productIds: null,
  products: {},
};

/** Maps a failed discount API result to Vietnamese field, product, and general messages. */
export function readDiscountSaveErrors(result: SaveResult): DiscountSaveErrors {
  if (result.status === "saved") {
    return { ...EMPTY_ERRORS, products: {} };
  }

  const fallbackGeneral = getSaveErrorMessage(result);
  if (result.status !== "invalid") {
    return { ...EMPTY_ERRORS, general: fallbackGeneral, products: {} };
  }

  const mapped: DiscountSaveErrors = {
    ...EMPTY_ERRORS,
    general: fallbackGeneral,
    products: {},
  };

  for (const [key, codes] of Object.entries(result.errors)) {
    if (key === "status") {
      mapped.general = FIELD_ERROR_MESSAGES.status;
      continue;
    }
    if (key === "startAt") {
      mapped.startAt = FIELD_ERROR_MESSAGES.startAt;
      continue;
    }
    if (key === "endAt") {
      mapped.endAt = FIELD_ERROR_MESSAGES.endAt;
      continue;
    }
    if (key === "percent") {
      mapped.percent = FIELD_ERROR_MESSAGES.percent;
      continue;
    }
    if (key === "productIds") {
      mapped.productIds = FIELD_ERROR_MESSAGES.productIds;
      continue;
    }

    const match = PRODUCT_KEY_PATTERN.exec(key);
    if (!match) {
      continue;
    }

    const productId = Number(match[1]);
    const code = codes[0];
    if (code && code in PRODUCT_ERROR_MESSAGES) {
      mapped.products[productId] = PRODUCT_ERROR_MESSAGES[code];
    }
  }

  return mapped;
}
