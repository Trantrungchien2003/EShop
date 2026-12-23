import { fromVietnamInput } from "@/lib/vietnam-time";

import type { DiscountCodeKind, SaveDiscountCodePayload } from "./types";

export const DISCOUNT_CODE_PATTERN = /^[A-Z0-9_-]{3,30}$/;
export const MAX_MONEY_AMOUNT = 100_000_000_000;
export const MAX_USES_LIMIT = 1_000_000_000;
export const MAX_NOTE_LENGTH = 500;

export type DiscountCodeFieldName =
  | "code"
  | "kind"
  | "percent"
  | "amountVnd"
  | "amountUsd"
  | "minOrderVnd"
  | "minOrderUsd"
  | "startAt"
  | "endAt"
  | "maxUses"
  | "note";

export type DiscountCodeFieldErrors = Partial<
  Record<DiscountCodeFieldName, string>
>;

export const DISCOUNT_CODE_FIELD_ORDER: readonly DiscountCodeFieldName[] = [
  "code",
  "kind",
  "percent",
  "amountVnd",
  "amountUsd",
  "minOrderVnd",
  "minOrderUsd",
  "startAt",
  "endAt",
  "maxUses",
  "note",
];

export type DiscountCodeFormValues = {
  code: string;
  kind: DiscountCodeKind;
  percent: string;
  amountVnd: string;
  amountUsd: string;
  minOrderVnd: string;
  minOrderUsd: string;
  startInput: string;
  endInput: string;
  maxUses: string;
  isActive: boolean;
  note: string;
};

export type DiscountCodeValidationContext = {
  /** Number of times this code has already been used (0 when creating). */
  usedCount: number;
  /** Original code when editing (sent verbatim when locked by usedCount > 0). */
  originalCode?: string;
  /** Original ISO timestamps and their datetime-local representations to preserve seconds when unchanged. */
  originalTimes?: {
    startAt: string;
    endAt: string;
    startInput: string;
    endInput: string;
  };
  /** Row version when editing. */
  version?: string;
};

export type DiscountCodeValidationResult =
  | { ok: true; payload: SaveDiscountCodePayload }
  | { ok: false; errors: DiscountCodeFieldErrors };

/** Normalizes a typed discount code by trimming and uppercasing. */
export function normalizeDiscountCodeInput(raw: string): string {
  return raw.trim().toUpperCase();
}

function parseWholeNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed)) return null;
  return parsed;
}

function parseUsdNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return null;
  return Math.round(parsed * 100) / 100;
}

/** Validates admin discount code form values in the browser and builds the API payload. */
export function validateDiscountCodeForm(
  values: DiscountCodeFormValues,
  context: DiscountCodeValidationContext = { usedCount: 0 },
): DiscountCodeValidationResult {
  const errors: DiscountCodeFieldErrors = {};
  const lockedCode =
    context.usedCount > 0 && context.originalCode != null
      ? context.originalCode
      : null;

  const normalizedCode = lockedCode ?? normalizeDiscountCodeInput(values.code);

  if (lockedCode === null) {
    if (!normalizedCode) {
      errors.code = "Vui lòng nhập mã giảm giá.";
    } else if (!DISCOUNT_CODE_PATTERN.test(normalizedCode)) {
      errors.code =
        "Mã gồm 3–30 ký tự chữ không dấu (A-Z), số (0-9), dấu gạch ngang (-) hoặc gạch dưới (_).";
    }
  }

  let percent: number | null = null;
  let amountVnd: number | null = null;
  let amountUsd: number | null = null;

  if (values.kind === "percent") {
    const parsedPercent = parseWholeNumber(values.percent);
    if (parsedPercent === null || parsedPercent < 1 || parsedPercent > 90) {
      errors.percent = "Phần trăm giảm phải là số nguyên từ 1 đến 90.";
    } else {
      percent = parsedPercent;
    }
  } else if (values.kind === "amount") {
    const vndText = values.amountVnd.trim();
    const usdText = values.amountUsd.trim();

    if (!vndText && !usdText) {
      const bothEmptyMessage = "Nhập ít nhất số tiền giảm VND hoặc USD.";
      errors.amountVnd = bothEmptyMessage;
      errors.amountUsd = bothEmptyMessage;
    } else {
      if (vndText) {
        const parsedVnd = parseWholeNumber(vndText);
        if (
          parsedVnd === null ||
          parsedVnd <= 0 ||
          parsedVnd > MAX_MONEY_AMOUNT
        ) {
          errors.amountVnd = "Số tiền giảm VND phải là số nguyên lớn hơn 0.";
        } else {
          amountVnd = parsedVnd;
        }
      }

      if (usdText) {
        const parsedUsd = parseUsdNumber(usdText);
        if (
          parsedUsd === null ||
          parsedUsd <= 0 ||
          parsedUsd > MAX_MONEY_AMOUNT
        ) {
          errors.amountUsd =
            "Số tiền giảm USD phải lớn hơn 0, tối đa 2 chữ số thập phân (ví dụ 10.50).";
        } else {
          amountUsd = parsedUsd;
        }
      }
    }
  } else {
    errors.kind = "Vui lòng chọn loại giảm giá hợp lệ.";
  }

  let minOrderVnd: number | null = null;
  if (values.minOrderVnd.trim()) {
    const parsedMinVnd = parseWholeNumber(values.minOrderVnd);
    if (
      parsedMinVnd === null ||
      parsedMinVnd < 0 ||
      parsedMinVnd > MAX_MONEY_AMOUNT
    ) {
      errors.minOrderVnd = "Đơn tối thiểu VND phải là số nguyên từ 0 trở lên.";
    } else {
      minOrderVnd = parsedMinVnd;
    }
  }

  let minOrderUsd: number | null = null;
  if (values.minOrderUsd.trim()) {
    const parsedMinUsd = parseUsdNumber(values.minOrderUsd);
    if (
      parsedMinUsd === null ||
      parsedMinUsd < 0 ||
      parsedMinUsd > MAX_MONEY_AMOUNT
    ) {
      errors.minOrderUsd =
        "Đơn tối thiểu USD phải từ 0 trở lên, tối đa 2 chữ số thập phân.";
    } else {
      minOrderUsd = parsedMinUsd;
    }
  }

  const trimmedStart = values.startInput.trim();
  const trimmedEnd = values.endInput.trim();
  if (!trimmedStart) {
    errors.startAt = "Vui lòng chọn thời gian bắt đầu.";
  }
  if (!trimmedEnd) {
    errors.endAt = "Vui lòng chọn thời gian kết thúc.";
  }

  const startAt = trimmedStart
    ? context.originalTimes && trimmedStart === context.originalTimes.startInput
      ? context.originalTimes.startAt
      : fromVietnamInput(trimmedStart)
    : "";
  const endAt = trimmedEnd
    ? context.originalTimes && trimmedEnd === context.originalTimes.endInput
      ? context.originalTimes.endAt
      : fromVietnamInput(trimmedEnd)
    : "";

  if (!errors.startAt && !errors.endAt) {
    const startMs = Date.parse(startAt);
    const endMs = Date.parse(endAt);
    if (!Number.isFinite(startMs)) {
      errors.startAt = "Thời gian bắt đầu không hợp lệ.";
    } else if (!Number.isFinite(endMs) || endMs <= startMs) {
      errors.endAt = "Thời gian kết thúc phải sau thời gian bắt đầu.";
    }
  }

  let maxUses: number | null = null;
  if (values.maxUses.trim()) {
    const parsedMaxUses = parseWholeNumber(values.maxUses);
    if (
      parsedMaxUses === null ||
      parsedMaxUses < 1 ||
      parsedMaxUses > MAX_USES_LIMIT
    ) {
      errors.maxUses =
        "Số lần dùng tối đa phải là số nguyên lớn hơn hoặc bằng 1.";
    } else if (context.usedCount > 0 && parsedMaxUses < context.usedCount) {
      errors.maxUses = `Số lần dùng tối đa không được nhỏ hơn số lần đã dùng (${context.usedCount}).`;
    } else {
      maxUses = parsedMaxUses;
    }
  }

  const trimmedNote = values.note.trim();
  if (trimmedNote.length > MAX_NOTE_LENGTH) {
    errors.note = `Ghi chú tối đa ${MAX_NOTE_LENGTH} ký tự.`;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const payload: SaveDiscountCodePayload = {
    code: normalizedCode,
    kind: values.kind,
    percent,
    amountVnd,
    amountUsd,
    minOrderVnd,
    minOrderUsd,
    startAt,
    endAt,
    maxUses,
    isActive: values.isActive,
    note: trimmedNote.length > 0 ? trimmedNote : null,
    ...(context.version !== undefined ? { version: context.version } : {}),
  };

  return { ok: true, payload };
}
