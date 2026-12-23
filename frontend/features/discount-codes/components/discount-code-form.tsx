"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { ArrowLeftIcon, RefreshCwIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { SaveBar } from "@/components/save-bar";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { TextareaField } from "@/components/textarea-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelectOption } from "@/components/ui/native-select";
import { saveToApi } from "@/lib/api/save-to-api";
import { formatPrice, type Currency } from "@/lib/format-price";
import { cn } from "@/lib/utils";
import { toVietnamInput } from "@/lib/vietnam-time";

import { DISCOUNT_CODES_PATH } from "../discount-code-filters";
import { readDiscountCodeSaveErrors } from "../discount-code-messages";
import {
  DISCOUNT_CODE_FIELD_ORDER,
  MAX_NOTE_LENGTH,
  validateDiscountCodeForm,
  type DiscountCodeFieldErrors,
  type DiscountCodeFieldName,
  type DiscountCodeFormValues,
} from "../discount-code-validation";
import type { DiscountCodeDetail, DiscountCodeKind } from "../types";
import { DiscountCodeDeleteButton } from "./discount-code-delete-button";
import { DiscountCodeStatusBadge } from "./discount-code-status-badge";

type DiscountCodeFormProps = {
  /** Missing when creating a new discount code. */
  discountCode?: DiscountCodeDetail;
};

function formatMoneyHint(
  raw: string,
  currency: Currency,
  fallback: string,
  allowZero: boolean,
): string {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  const pattern = currency === "VND" ? /^\d+$/ : /^\d+(?:\.\d{1,2})?$/;
  if (!pattern.test(trimmed)) return fallback;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return fallback;
  if (!allowZero && parsed <= 0) return fallback;
  return `Sẽ lưu: ${formatPrice(parsed, currency)}`;
}

export function DiscountCodeForm({ discountCode }: DiscountCodeFormProps) {
  const router = useRouter();
  const activeId = useId();
  const activeHintId = `${activeId}-hint`;

  const isEditing = discountCode !== undefined;
  const isUsed = isEditing && discountCode.usedCount > 0;

  const initialStartInput = discountCode
    ? toVietnamInput(discountCode.startAt)
    : "";
  const initialEndInput = discountCode
    ? toVietnamInput(discountCode.endAt)
    : "";

  const [values, setValues] = useState<DiscountCodeFormValues>(() => ({
    code: discountCode?.code ?? "",
    kind: discountCode?.kind ?? "percent",
    percent: discountCode?.percent != null ? String(discountCode.percent) : "",
    amountVnd:
      discountCode?.amountVnd != null ? String(discountCode.amountVnd) : "",
    amountUsd:
      discountCode?.amountUsd != null ? String(discountCode.amountUsd) : "",
    minOrderVnd:
      discountCode?.minOrderVnd != null ? String(discountCode.minOrderVnd) : "",
    minOrderUsd:
      discountCode?.minOrderUsd != null ? String(discountCode.minOrderUsd) : "",
    startInput: initialStartInput,
    endInput: initialEndInput,
    maxUses: discountCode?.maxUses != null ? String(discountCode.maxUses) : "",
    isActive: discountCode?.isActive ?? true,
    note: discountCode?.note ?? "",
  }));

  const [saving, setSaving] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [outdated, setOutdated] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<DiscountCodeFieldErrors>({});

  const codeRef = useRef<HTMLInputElement>(null);
  const kindRef = useRef<HTMLSelectElement>(null);
  const percentRef = useRef<HTMLInputElement>(null);
  const amountVndRef = useRef<HTMLInputElement>(null);
  const amountUsdRef = useRef<HTMLInputElement>(null);
  const minOrderVndRef = useRef<HTMLInputElement>(null);
  const minOrderUsdRef = useRef<HTMLInputElement>(null);
  const startAtRef = useRef<HTMLInputElement>(null);
  const endAtRef = useRef<HTMLInputElement>(null);
  const maxUsesRef = useRef<HTMLInputElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);

  function focusFirstError(errors: DiscountCodeFieldErrors) {
    const map: Record<DiscountCodeFieldName, HTMLElement | null> = {
      code: codeRef.current,
      kind: kindRef.current,
      percent: percentRef.current,
      amountVnd: amountVndRef.current,
      amountUsd: amountUsdRef.current,
      minOrderVnd: minOrderVndRef.current,
      minOrderUsd: minOrderUsdRef.current,
      startAt: startAtRef.current,
      endAt: endAtRef.current,
      maxUses: maxUsesRef.current,
      note: noteRef.current,
    };

    for (const fieldName of DISCOUNT_CODE_FIELD_ORDER) {
      if (errors[fieldName]) {
        map[fieldName]?.focus();
        return;
      }
    }
  }

  function clearFieldError(...names: DiscountCodeFieldName[]) {
    setFieldErrors((previous) => {
      let changed = false;
      const next = { ...previous };
      for (const name of names) {
        if (next[name]) {
          delete next[name];
          changed = true;
        }
      }
      return changed ? next : previous;
    });
  }

  function handleKindChange(nextKind: DiscountCodeKind) {
    setValues((previous) => ({ ...previous, kind: nextKind }));
    clearFieldError("kind", "percent", "amountVnd", "amountUsd");
    if (generalError) setGeneralError(null);
  }

  function handleReload() {
    setOutdated(false);
    setGeneralError(null);
    setFieldErrors({});
    router.refresh();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const validation = validateDiscountCodeForm(values, {
      usedCount: discountCode?.usedCount ?? 0,
      originalCode: discountCode?.code,
      originalTimes: discountCode
        ? {
            startAt: discountCode.startAt,
            endAt: discountCode.endAt,
            startInput: initialStartInput,
            endInput: initialEndInput,
          }
        : undefined,
      version: discountCode?.version,
    });

    if (!validation.ok) {
      setFieldErrors(validation.errors);
      setOutdated(false);
      setGeneralError(
        "Thông tin chưa hợp lệ. Vui lòng kiểm tra lại các ô được đánh dấu.",
      );
      focusFirstError(validation.errors);
      return;
    }

    setSaving(true);
    setGeneralError(null);
    setOutdated(false);
    setFieldErrors({});

    const result = discountCode
      ? await saveToApi(
          "PUT",
          `/api/admin/discount-codes/${discountCode.id}`,
          validation.payload,
        )
      : await saveToApi<{ id: number }>(
          "POST",
          "/api/admin/discount-codes",
          validation.payload,
        );

    if (result.status === "saved") {
      // Replacing keeps the saved form out of the browser's history.
      router.replace(DISCOUNT_CODES_PATH);
      return;
    }

    const mapped = readDiscountCodeSaveErrors(result);
    setGeneralError(mapped.general);
    setOutdated(mapped.outdated);
    setFieldErrors(mapped.fields);
    setSaving(false);
    focusFirstError(mapped.fields);
  }

  const parsedPercent = Number(values.percent.trim());
  const showHighDiscountNotice =
    values.kind === "percent" &&
    /^\d+$/.test(values.percent.trim()) &&
    parsedPercent > 50 &&
    parsedPercent <= 90;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-3">
        <Link
          href={DISCOUNT_CODES_PATH}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "-ml-2 min-h-11 gap-1.5 sm:min-h-8",
          )}
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          Danh sách mã giảm giá
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-heading text-2xl font-semibold">
            {isEditing
              ? `Sửa mã giảm giá ${discountCode.code}`
              : "Tạo mã giảm giá"}
          </h1>
          {discountCode && (
            <DiscountCodeStatusBadge status={discountCode.status} />
          )}
        </div>
      </div>

      {outdated && (
        <div
          role="alert"
          className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
        >
          <p className="font-medium">{generalError}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleReload}
            className="min-h-11 gap-1.5 sm:min-h-8"
          >
            <RefreshCwIcon className="size-4" aria-hidden="true" />
            Tải lại dữ liệu
          </Button>
        </div>
      )}

      <form
        method="post"
        noValidate
        onSubmit={handleSubmit}
        className="space-y-6"
      >
        <fieldset className="space-y-4 rounded-lg border border-border p-4">
          <legend className="px-1 text-sm font-medium">
            Mã và mức giảm giá
          </legend>

          <TextField
            ref={codeRef}
            label="Mã giảm giá"
            name="code"
            type="text"
            autoComplete="off"
            spellCheck={false}
            required
            maxLength={30}
            disabled={isUsed || saving}
            value={values.code}
            placeholder="Ví dụ: TET2027"
            hint={
              isUsed
                ? `Mã đã được sử dụng ${discountCode.usedCount} lần nên không thể đổi.`
                : "3–30 ký tự chữ không dấu (A-Z), số (0-9), dấu - hoặc _. Tự viết hoa khi gõ."
            }
            error={fieldErrors.code}
            className="font-mono uppercase"
            onChange={(event) => {
              setValues((previous) => ({
                ...previous,
                code: event.target.value.toUpperCase(),
              }));
              clearFieldError("code");
              if (generalError) setGeneralError(null);
            }}
          />

          <SelectField
            ref={kindRef}
            label="Loại giảm giá"
            name="kind"
            required
            disabled={saving}
            value={values.kind}
            error={fieldErrors.kind}
            onChange={(event) =>
              handleKindChange(event.target.value as DiscountCodeKind)
            }
          >
            <NativeSelectOption value="percent">
              Phần trăm (%)
            </NativeSelectOption>
            <NativeSelectOption value="amount">
              Số tiền cố định
            </NativeSelectOption>
          </SelectField>

          {values.kind === "percent" ? (
            <div className="space-y-2">
              <TextField
                ref={percentRef}
                label="Phần trăm giảm (%)"
                name="percent"
                type="number"
                inputMode="numeric"
                min={1}
                max={90}
                step={1}
                required
                disabled={saving}
                value={values.percent}
                hint="Số nguyên từ 1 đến 90. Áp dụng cho cả đơn VND và USD."
                error={fieldErrors.percent}
                onChange={(event) => {
                  setValues((previous) => ({
                    ...previous,
                    percent: event.target.value,
                  }));
                  clearFieldError("percent");
                  if (generalError) setGeneralError(null);
                }}
              />
              {showHighDiscountNotice && (
                <p
                  role="status"
                  className="text-sm text-amber-700 dark:text-amber-400"
                >
                  Giảm trên 50%: hãy kiểm tra quy định khuyến mại trước khi lưu.
                </p>
              )}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                ref={amountVndRef}
                label="Số tiền giảm (VND)"
                name="amountVnd"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                disabled={saving}
                value={values.amountVnd}
                placeholder="Ví dụ: 100000"
                hint={formatMoneyHint(
                  values.amountVnd,
                  "VND",
                  "Số nguyên dương VND. Có thể bỏ trống nếu chỉ dùng cho USD.",
                  false,
                )}
                error={fieldErrors.amountVnd}
                onChange={(event) => {
                  setValues((previous) => ({
                    ...previous,
                    amountVnd: event.target.value,
                  }));
                  clearFieldError("amountVnd", "amountUsd");
                  if (generalError) setGeneralError(null);
                }}
              />

              <TextField
                ref={amountUsdRef}
                label="Số tiền giảm (USD)"
                name="amountUsd"
                type="number"
                inputMode="decimal"
                min={0.01}
                step={0.01}
                disabled={saving}
                value={values.amountUsd}
                placeholder="Ví dụ: 10.00"
                hint={formatMoneyHint(
                  values.amountUsd,
                  "USD",
                  "Số tiền USD (tối đa 2 số lẻ). Có thể bỏ trống nếu chỉ dùng cho VND.",
                  false,
                )}
                error={fieldErrors.amountUsd}
                onChange={(event) => {
                  setValues((previous) => ({
                    ...previous,
                    amountUsd: event.target.value,
                  }));
                  clearFieldError("amountVnd", "amountUsd");
                  if (generalError) setGeneralError(null);
                }}
              />
            </div>
          )}
        </fieldset>

        <fieldset className="space-y-4 rounded-lg border border-border p-4">
          <legend className="px-1 text-sm font-medium">
            Điều kiện đơn hàng và thời gian áp dụng
          </legend>

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              ref={minOrderVndRef}
              label="Đơn tối thiểu (VND)"
              name="minOrderVnd"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              disabled={saving}
              value={values.minOrderVnd}
              placeholder="Để trống nếu không yêu cầu"
              hint={formatMoneyHint(
                values.minOrderVnd,
                "VND",
                "Không gồm phí vận chuyển. Để trống nếu không yêu cầu.",
                true,
              )}
              error={fieldErrors.minOrderVnd}
              onChange={(event) => {
                setValues((previous) => ({
                  ...previous,
                  minOrderVnd: event.target.value,
                }));
                clearFieldError("minOrderVnd");
                if (generalError) setGeneralError(null);
              }}
            />

            <TextField
              ref={minOrderUsdRef}
              label="Đơn tối thiểu (USD)"
              name="minOrderUsd"
              type="number"
              inputMode="decimal"
              min={0}
              step={0.01}
              disabled={saving}
              value={values.minOrderUsd}
              placeholder="Để trống nếu không yêu cầu"
              hint={formatMoneyHint(
                values.minOrderUsd,
                "USD",
                "Không gồm phí vận chuyển. Để trống nếu không yêu cầu.",
                true,
              )}
              error={fieldErrors.minOrderUsd}
              onChange={(event) => {
                setValues((previous) => ({
                  ...previous,
                  minOrderUsd: event.target.value,
                }));
                clearFieldError("minOrderUsd");
                if (generalError) setGeneralError(null);
              }}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              ref={startAtRef}
              label="Thời gian bắt đầu"
              name="startAt"
              type="datetime-local"
              required
              disabled={saving}
              value={values.startInput}
              hint="Giờ Việt Nam (UTC+7)"
              error={fieldErrors.startAt}
              onChange={(event) => {
                setValues((previous) => ({
                  ...previous,
                  startInput: event.target.value,
                }));
                clearFieldError("startAt", "endAt");
                if (generalError) setGeneralError(null);
              }}
            />

            <TextField
              ref={endAtRef}
              label="Thời gian kết thúc"
              name="endAt"
              type="datetime-local"
              required
              disabled={saving}
              value={values.endInput}
              hint="Giờ Việt Nam (UTC+7). Phải sau thời gian bắt đầu."
              error={fieldErrors.endAt}
              onChange={(event) => {
                setValues((previous) => ({
                  ...previous,
                  endInput: event.target.value,
                }));
                clearFieldError("endAt");
                if (generalError) setGeneralError(null);
              }}
            />
          </div>

          <TextField
            ref={maxUsesRef}
            label="Số lần dùng tối đa"
            name="maxUses"
            type="number"
            inputMode="numeric"
            min={isUsed ? discountCode.usedCount : 1}
            step={1}
            disabled={saving}
            value={values.maxUses}
            placeholder="Để trống = không giới hạn"
            hint={
              discountCode
                ? `Đã dùng ${discountCode.usedCount} lần. Để trống nếu không giới hạn.`
                : "Để trống nếu không giới hạn số lần dùng."
            }
            error={fieldErrors.maxUses}
            onChange={(event) => {
              setValues((previous) => ({
                ...previous,
                maxUses: event.target.value,
              }));
              clearFieldError("maxUses");
              if (generalError) setGeneralError(null);
            }}
          />
        </fieldset>

        <fieldset className="space-y-4 rounded-lg border border-border p-4">
          <legend className="px-1 text-sm font-medium">
            Trạng thái và ghi chú
          </legend>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <input
                id={activeId}
                type="checkbox"
                name="isActive"
                checked={values.isActive}
                disabled={saving}
                aria-describedby={activeHintId}
                onChange={(event) => {
                  setValues((previous) => ({
                    ...previous,
                    isActive: event.target.checked,
                  }));
                  if (generalError) setGeneralError(null);
                }}
                className="size-4 rounded border border-input accent-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              />
              <Label htmlFor={activeId}>Bật mã giảm giá</Label>
            </div>
            <p id={activeHintId} className="text-sm text-muted-foreground">
              Tắt mã để ngừng áp dụng ngay mà vẫn giữ lịch sử sử dụng.
            </p>
          </div>

          <TextareaField
            ref={noteRef}
            label="Ghi chú nội bộ (không bắt buộc)"
            name="note"
            rows={3}
            maxLength={MAX_NOTE_LENGTH}
            disabled={saving}
            value={values.note}
            placeholder="Ví dụ: Chương trình tri ân khách hàng tháng 12"
            hint={`Tối đa ${MAX_NOTE_LENGTH} ký tự. Chỉ nhân viên quản trị nhìn thấy.`}
            error={fieldErrors.note}
            onChange={(event) => {
              setValues((previous) => ({
                ...previous,
                note: event.target.value,
              }));
              clearFieldError("note");
              if (generalError) setGeneralError(null);
            }}
          />
        </fieldset>

        <SaveBar
          saving={saving}
          error={outdated ? null : generalError}
          cancelHref={DISCOUNT_CODES_PATH}
        />
      </form>

      {discountCode && (
        <section className="space-y-3 rounded-lg border border-border p-4">
          <h2 className="font-heading text-base font-semibold">
            Xóa mã giảm giá
          </h2>
          {discountCode.usedCount === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Mã này chưa được sử dụng lần nào nên bạn có thể xóa vĩnh viễn.
              </p>
              <DiscountCodeDeleteButton
                id={discountCode.id}
                code={discountCode.code}
                usedCount={discountCode.usedCount}
                redirectTo={DISCOUNT_CODES_PATH}
                size="default"
                disabled={saving}
              />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Mã giảm giá này đã được sử dụng {discountCode.usedCount} lần nên
              không thể xóa. Bạn có thể bỏ chọn “Bật mã giảm giá” ở trên để tạm
              ngưng sử dụng.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
