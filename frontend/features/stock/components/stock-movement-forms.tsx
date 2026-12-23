"use client";

import { CheckCircle2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";

import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { TextareaField } from "@/components/textarea-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelectOption } from "@/components/ui/native-select";
import { saveToApi } from "@/lib/api/save-to-api";
import {
  formatSerialListPreview,
  MAX_SERIAL_BATCH,
  normalizeSerialNumber,
  parseSerialLines,
  readSerialNumbersFromPayload,
} from "@/lib/serial-numbers";

import { STOCK_REMOVAL_REASON_OPTIONS } from "../stock-labels";
import {
  MAX_STOCK_NOTE_LENGTH,
  MAX_STOCK_QUANTITY,
  MIN_STOCK_QUANTITY,
  readStockMutationErrors,
  validateSerialStockReceipt,
  validateSerialStockRemoval,
  validateStockReceipt,
  validateStockRemoval,
  type StockFieldErrors,
} from "../stock-validation";
import type { StockChangeResponse } from "../types";

type StockMovementFormsProps = {
  productId: number;
  tracksSerials: boolean;
  inStockSerials: string[];
};

type SubmittingForm = null | "receipt" | "removal";

const FILTER_THRESHOLD = 6;

export function StockMovementForms({
  productId,
  tracksSerials,
  inStockSerials,
}: StockMovementFormsProps) {
  const router = useRouter();
  const removalSerialListId = useId();
  const removalSerialErrorId = `${removalSerialListId}-error`;
  const removalFilterId = useId();

  const [submitting, setSubmitting] = useState<SubmittingForm>(null);

  const [receiptQuantity, setReceiptQuantity] = useState("");
  const [receiptSerialText, setReceiptSerialText] = useState("");
  const [receiptNote, setReceiptNote] = useState("");
  const [receiptErrors, setReceiptErrors] = useState<StockFieldErrors>({});
  const [receiptGeneralError, setReceiptGeneralError] = useState<string | null>(
    null,
  );
  const [receiptFeedback, setReceiptFeedback] = useState<string | null>(null);

  const [removalQuantity, setRemovalQuantity] = useState("");
  const [selectedRemovalSerials, setSelectedRemovalSerials] = useState<
    string[]
  >([]);
  const [removalSerialFilter, setRemovalSerialFilter] = useState("");
  const [removalReason, setRemovalReason] = useState("");
  const [removalNote, setRemovalNote] = useState("");
  const [removalErrors, setRemovalErrors] = useState<StockFieldErrors>({});
  const [removalGeneralError, setRemovalGeneralError] = useState<string | null>(
    null,
  );
  const [removalFeedback, setRemovalFeedback] = useState<string | null>(null);

  const receiptQuantityRef = useRef<HTMLInputElement>(null);
  const receiptSerialsRef = useRef<HTMLTextAreaElement>(null);
  const receiptNoteRef = useRef<HTMLTextAreaElement>(null);
  const removalQuantityRef = useRef<HTMLInputElement>(null);
  const removalSerialsContainerRef = useRef<HTMLDivElement>(null);
  const removalReasonRef = useRef<HTMLSelectElement>(null);
  const removalNoteRef = useRef<HTMLTextAreaElement>(null);

  const busy = submitting !== null;
  const noteRequiredForRemoval = removalReason === "other";

  const parsedReceiptSerials = tracksSerials
    ? parseSerialLines(receiptSerialText)
    : null;

  const inStockSet = new Set(inStockSerials);
  const activeSelectedSerials = selectedRemovalSerials.filter((serial) =>
    inStockSet.has(serial),
  );
  const selectedRemovalSet = new Set(activeSelectedSerials);

  const showRemovalSerialFilter =
    inStockSerials.length > FILTER_THRESHOLD ||
    (inStockSerials.length > 0 && removalSerialFilter.length > 0);
  const normalizedFilter = showRemovalSerialFilter
    ? normalizeSerialNumber(removalSerialFilter)
    : "";
  const visibleInStockSerials = normalizedFilter
    ? inStockSerials.filter((serial) => serial.includes(normalizedFilter))
    : inStockSerials;

  const receiptSerialError =
    receiptErrors.serialNumbers ?? receiptErrors.quantity;
  const removalSerialError =
    removalErrors.serialNumbers ?? removalErrors.quantity;

  function focusReceiptError(errors: StockFieldErrors) {
    if (tracksSerials && (errors.serialNumbers || errors.quantity)) {
      receiptSerialsRef.current?.focus();
    } else if (errors.serialNumbers) {
      receiptSerialsRef.current?.focus();
    } else if (errors.quantity) {
      receiptQuantityRef.current?.focus();
    } else if (errors.note) {
      receiptNoteRef.current?.focus();
    }
  }

  function focusRemovalError(errors: StockFieldErrors) {
    if (tracksSerials && (errors.serialNumbers || errors.quantity)) {
      removalSerialsContainerRef.current?.focus();
    } else if (errors.serialNumbers) {
      removalSerialsContainerRef.current?.focus();
    } else if (errors.quantity) {
      removalQuantityRef.current?.focus();
    } else if (errors.reason) {
      removalReasonRef.current?.focus();
    } else if (errors.note) {
      removalNoteRef.current?.focus();
    }
  }

  function toggleRemovalSerial(serial: string, checked: boolean) {
    setSelectedRemovalSerials((previous) => {
      const current = previous.filter((item) => inStockSet.has(item));
      if (checked) {
        return current.includes(serial) ? current : [...current, serial];
      }
      return current.filter((item) => item !== serial);
    });
    if (removalErrors.serialNumbers || removalErrors.quantity) {
      setRemovalErrors((previous) => ({
        ...previous,
        serialNumbers: undefined,
        quantity: undefined,
      }));
    }
    if (removalGeneralError) setRemovalGeneralError(null);
  }

  function clearRemovalSelection() {
    setSelectedRemovalSerials([]);
    if (removalErrors.serialNumbers || removalErrors.quantity) {
      setRemovalErrors((previous) => ({
        ...previous,
        serialNumbers: undefined,
        quantity: undefined,
      }));
    }
  }

  async function handleReceiptSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setReceiptFeedback(null);
    setReceiptGeneralError(null);

    if (tracksSerials) {
      const validated = validateSerialStockReceipt({
        serialText: receiptSerialText,
        note: receiptNote,
      });
      if (!validated.ok) {
        setReceiptErrors(validated.errors);
        focusReceiptError(validated.errors);
        return;
      }

      setSubmitting("receipt");
      setReceiptErrors({});

      const result = await saveToApi<StockChangeResponse>(
        "POST",
        "/api/admin/stock/receipts",
        {
          productId,
          quantity: validated.value.quantity,
          note: validated.value.note,
          serialNumbers: validated.value.serialNumbers,
        },
      );

      setSubmitting(null);

      if (result.status === "saved") {
        setReceiptSerialText("");
        setReceiptNote("");
        setReceiptErrors({});
        setReceiptGeneralError(null);
        setReceiptFeedback(
          `Đã nhập ${validated.value.quantity} sản phẩm theo serial.`,
        );
        router.refresh();
        return;
      }

      const mapped = readStockMutationErrors(result, { tracksSerials: true });
      setReceiptErrors(mapped.fields);
      setReceiptGeneralError(mapped.general);
      focusReceiptError(mapped.fields);
      return;
    }

    const validated = validateStockReceipt({
      quantity: receiptQuantity,
      note: receiptNote,
    });
    if (!validated.ok) {
      setReceiptErrors(validated.errors);
      focusReceiptError(validated.errors);
      return;
    }

    setSubmitting("receipt");
    setReceiptErrors({});

    const result = await saveToApi<StockChangeResponse>(
      "POST",
      "/api/admin/stock/receipts",
      {
        productId,
        quantity: validated.value.quantity,
        note: validated.value.note,
      },
    );

    setSubmitting(null);

    if (result.status === "saved") {
      setReceiptQuantity("");
      setReceiptNote("");
      setReceiptErrors({});
      setReceiptGeneralError(null);
      setReceiptFeedback(`Đã nhập ${validated.value.quantity} sản phẩm.`);
      router.refresh();
      return;
    }

    const mapped = readStockMutationErrors(result);
    setReceiptErrors(mapped.fields);
    setReceiptGeneralError(mapped.general);
    focusReceiptError(mapped.fields);
  }

  async function handleRemovalSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setRemovalFeedback(null);
    setRemovalGeneralError(null);

    if (tracksSerials) {
      const validated = validateSerialStockRemoval({
        selectedSerials: activeSelectedSerials,
        reason: removalReason,
        note: removalNote,
      });
      if (!validated.ok) {
        setRemovalErrors(validated.errors);
        focusRemovalError(validated.errors);
        return;
      }

      setSubmitting("removal");
      setRemovalErrors({});

      const result = await saveToApi<StockChangeResponse>(
        "POST",
        "/api/admin/stock/removals",
        {
          productId,
          quantity: validated.value.quantity,
          reason: validated.value.reason,
          note: validated.value.note,
          serialNumbers: validated.value.serialNumbers,
        },
      );

      setSubmitting(null);

      if (result.status === "saved") {
        setSelectedRemovalSerials([]);
        setRemovalSerialFilter("");
        setRemovalReason("");
        setRemovalNote("");
        setRemovalErrors({});
        setRemovalGeneralError(null);
        setRemovalFeedback(
          `Đã xuất ${validated.value.quantity} sản phẩm theo serial.`,
        );
        router.refresh();
        return;
      }

      const mapped = readStockMutationErrors(result, {
        requireNote: validated.value.reason === "other",
        tracksSerials: true,
      });
      setRemovalErrors(mapped.fields);
      setRemovalGeneralError(mapped.general);
      if (
        result.status === "conflict" &&
        result.reason === "serialsNotInStock"
      ) {
        const missingSet = new Set(
          readSerialNumbersFromPayload(result.data.serialNumbers),
        );
        if (missingSet.size > 0) {
          setSelectedRemovalSerials((previous) =>
            previous.filter((serial) => !missingSet.has(serial)),
          );
        }
        router.refresh();
      } else if (
        result.status === "conflict" &&
        result.reason === "notEnoughStock"
      ) {
        router.refresh();
      }
      focusRemovalError(mapped.fields);
      return;
    }

    const validated = validateStockRemoval({
      quantity: removalQuantity,
      reason: removalReason,
      note: removalNote,
    });
    if (!validated.ok) {
      setRemovalErrors(validated.errors);
      focusRemovalError(validated.errors);
      return;
    }

    setSubmitting("removal");
    setRemovalErrors({});

    const result = await saveToApi<StockChangeResponse>(
      "POST",
      "/api/admin/stock/removals",
      {
        productId,
        quantity: validated.value.quantity,
        reason: validated.value.reason,
        note: validated.value.note,
      },
    );

    setSubmitting(null);

    if (result.status === "saved") {
      setRemovalQuantity("");
      setRemovalReason("");
      setRemovalNote("");
      setRemovalErrors({});
      setRemovalGeneralError(null);
      setRemovalFeedback(`Đã xuất ${validated.value.quantity} sản phẩm.`);
      router.refresh();
      return;
    }

    const mapped = readStockMutationErrors(result, {
      requireNote: validated.value.reason === "other",
    });
    setRemovalErrors(mapped.fields);
    setRemovalGeneralError(mapped.general);
    focusRemovalError(mapped.fields);
  }

  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-2">
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Nhập kho</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            method="post"
            noValidate
            onSubmit={handleReceiptSubmit}
            className="space-y-4"
          >
            {receiptFeedback && (
              <p
                role="status"
                aria-live="polite"
                className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
              >
                <CheckCircle2Icon
                  className="size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{receiptFeedback}</span>
              </p>
            )}

            {tracksSerials && parsedReceiptSerials ? (
              <div className="space-y-2">
                <TextareaField
                  ref={receiptSerialsRef}
                  label="Số serial (mỗi dòng một số)"
                  name="receiptSerials"
                  rows={6}
                  required
                  disabled={busy}
                  placeholder="Quét mã vạch hoặc nhập mỗi dòng một số serial…"
                  hint={`Số lượng tự đếm: ${parsedReceiptSerials.valid.length} serial hợp lệ (tối đa ${MAX_SERIAL_BATCH} số mỗi lần).`}
                  error={receiptSerialError}
                  className="font-mono text-sm"
                  value={receiptSerialText}
                  onChange={(event) => {
                    setReceiptSerialText(event.target.value);
                    if (receiptErrors.serialNumbers || receiptErrors.quantity) {
                      setReceiptErrors((previous) => ({
                        ...previous,
                        serialNumbers: undefined,
                        quantity: undefined,
                      }));
                    }
                    if (receiptGeneralError) setReceiptGeneralError(null);
                  }}
                />

                {!receiptSerialError &&
                  parsedReceiptSerials.invalid.length > 0 && (
                    <p className="text-sm text-amber-800 dark:text-amber-300">
                      Dòng sai định dạng ({parsedReceiptSerials.invalid.length}
                      ): {formatSerialListPreview(parsedReceiptSerials.invalid)}
                      .
                    </p>
                  )}

                {!receiptSerialError &&
                  parsedReceiptSerials.duplicates.length > 0 && (
                    <p className="text-sm text-amber-800 dark:text-amber-300">
                      Serial bị trùng ({parsedReceiptSerials.duplicates.length}
                      ):{" "}
                      {formatSerialListPreview(parsedReceiptSerials.duplicates)}
                      .
                    </p>
                  )}

                {!receiptSerialError &&
                  parsedReceiptSerials.valid.length > MAX_SERIAL_BATCH && (
                    <p className="text-sm text-amber-800 dark:text-amber-300">
                      Đã vượt quá giới hạn {MAX_SERIAL_BATCH} số serial mỗi lần
                      nhập.
                    </p>
                  )}
              </div>
            ) : (
              <TextField
                ref={receiptQuantityRef}
                label="Số lượng nhập"
                name="receiptQuantity"
                type="number"
                inputMode="numeric"
                min={MIN_STOCK_QUANTITY}
                max={MAX_STOCK_QUANTITY}
                step={1}
                required
                disabled={busy}
                value={receiptQuantity}
                hint="Số nguyên từ 1 trở lên."
                error={receiptErrors.quantity}
                className="min-h-11 sm:min-h-9"
                onChange={(event) => {
                  setReceiptQuantity(event.target.value);
                  if (receiptErrors.quantity) {
                    setReceiptErrors((previous) => ({
                      ...previous,
                      quantity: undefined,
                    }));
                  }
                  if (receiptGeneralError) setReceiptGeneralError(null);
                }}
              />
            )}

            <TextareaField
              ref={receiptNoteRef}
              label="Ghi chú"
              name="receiptNote"
              rows={3}
              maxLength={MAX_STOCK_NOTE_LENGTH}
              disabled={busy}
              placeholder="Số phiếu nhập, lô hàng… (không bắt buộc)"
              value={receiptNote}
              error={receiptErrors.note}
              onChange={(event) => {
                setReceiptNote(event.target.value);
                if (receiptErrors.note) {
                  setReceiptErrors((previous) => ({
                    ...previous,
                    note: undefined,
                  }));
                }
                if (receiptGeneralError) setReceiptGeneralError(null);
              }}
            />

            {receiptGeneralError && (
              <p role="alert" className="text-sm text-destructive">
                {receiptGeneralError}
              </p>
            )}

            <Button
              type="submit"
              disabled={busy}
              className="min-h-11 w-full px-4 sm:min-h-9 sm:w-auto"
            >
              {submitting === "receipt"
                ? "Đang lưu…"
                : tracksSerials && parsedReceiptSerials
                  ? parsedReceiptSerials.valid.length > 0
                    ? `Nhập kho (${parsedReceiptSerials.valid.length})`
                    : "Nhập kho"
                  : "Nhập kho"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Xuất kho</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            method="post"
            noValidate
            onSubmit={handleRemovalSubmit}
            className="space-y-4"
          >
            {removalFeedback && (
              <p
                role="status"
                aria-live="polite"
                className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
              >
                <CheckCircle2Icon
                  className="size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{removalFeedback}</span>
              </p>
            )}

            {tracksSerials ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p
                    id={removalSerialListId}
                    className="text-sm leading-none font-medium"
                  >
                    Chọn số serial xuất kho ({activeSelectedSerials.length}/
                    {inStockSerials.length})
                  </p>
                  {activeSelectedSerials.length > 0 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={clearRemovalSelection}
                      className="inline-flex min-h-11 items-center text-xs font-medium text-primary hover:underline sm:min-h-0"
                    >
                      Bỏ chọn tất cả
                    </button>
                  )}
                </div>

                {showRemovalSerialFilter && (
                  <div>
                    <Label htmlFor={removalFilterId} className="sr-only">
                      Lọc số serial trong kho
                    </Label>
                    <Input
                      id={removalFilterId}
                      type="search"
                      disabled={busy}
                      placeholder="Lọc số serial trong kho…"
                      value={removalSerialFilter}
                      onChange={(event) =>
                        setRemovalSerialFilter(event.target.value)
                      }
                      className="min-h-11 sm:min-h-9"
                    />
                  </div>
                )}

                <div
                  ref={removalSerialsContainerRef}
                  role="group"
                  aria-labelledby={removalSerialListId}
                  tabIndex={-1}
                  aria-describedby={
                    removalSerialError ? removalSerialErrorId : undefined
                  }
                  className="max-h-60 overflow-y-auto rounded-md border border-border focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  {inStockSerials.length === 0 ? (
                    <p className="p-4 text-center text-sm text-muted-foreground">
                      Hiện không còn số serial nào trong kho để xuất.
                    </p>
                  ) : visibleInStockSerials.length === 0 ? (
                    <p className="p-4 text-center text-sm text-muted-foreground">
                      Không có số serial nào khớp với bộ lọc.
                    </p>
                  ) : (
                    <div className="divide-y divide-border">
                      {visibleInStockSerials.map((serial) => {
                        const checked = selectedRemovalSet.has(serial);
                        return (
                          <label
                            key={serial}
                            className="flex min-h-11 cursor-pointer items-center gap-2.5 px-3 py-2 text-sm hover:bg-muted/40 sm:min-h-9"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={busy}
                              onChange={(event) =>
                                toggleRemovalSerial(
                                  serial,
                                  event.target.checked,
                                )
                              }
                              className="size-4 shrink-0 rounded border border-input accent-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                            />
                            <span className="min-w-0 font-mono break-all">
                              {serial}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                <p className="text-sm text-muted-foreground">
                  Số lượng xuất: {activeSelectedSerials.length} (tối đa{" "}
                  {MAX_SERIAL_BATCH} số mỗi lần).
                </p>

                {removalSerialError && (
                  <p
                    id={removalSerialErrorId}
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {removalSerialError}
                  </p>
                )}
              </div>
            ) : (
              <TextField
                ref={removalQuantityRef}
                label="Số lượng xuất"
                name="removalQuantity"
                type="number"
                inputMode="numeric"
                min={MIN_STOCK_QUANTITY}
                max={MAX_STOCK_QUANTITY}
                step={1}
                required
                disabled={busy}
                value={removalQuantity}
                hint="Số nguyên từ 1 trở lên, không vượt quá tồn kho hiện tại."
                error={removalErrors.quantity}
                className="min-h-11 sm:min-h-9"
                onChange={(event) => {
                  setRemovalQuantity(event.target.value);
                  if (removalErrors.quantity) {
                    setRemovalErrors((previous) => ({
                      ...previous,
                      quantity: undefined,
                    }));
                  }
                  if (removalGeneralError) setRemovalGeneralError(null);
                }}
              />
            )}

            <SelectField
              ref={removalReasonRef}
              label="Lý do xuất kho"
              name="removalReason"
              required
              disabled={busy}
              value={removalReason}
              error={removalErrors.reason}
              className="[&_select]:min-h-11 [&_select]:text-base sm:[&_select]:min-h-9 md:[&_select]:text-sm"
              onChange={(event) => {
                const nextReason = event.target.value;
                setRemovalReason(nextReason);
                if (removalErrors.reason || removalErrors.note) {
                  setRemovalErrors((previous) => ({
                    ...previous,
                    reason: undefined,
                    note: nextReason === "other" ? previous.note : undefined,
                  }));
                }
                if (removalGeneralError) setRemovalGeneralError(null);
              }}
            >
              <NativeSelectOption value="">Chọn lý do</NativeSelectOption>
              {STOCK_REMOVAL_REASON_OPTIONS.map((option) => (
                <NativeSelectOption key={option.value} value={option.value}>
                  {option.label}
                </NativeSelectOption>
              ))}
            </SelectField>

            <TextareaField
              ref={removalNoteRef}
              label={noteRequiredForRemoval ? "Ghi chú (bắt buộc)" : "Ghi chú"}
              name="removalNote"
              rows={3}
              maxLength={MAX_STOCK_NOTE_LENGTH}
              required={noteRequiredForRemoval}
              disabled={busy}
              placeholder={
                noteRequiredForRemoval
                  ? "Nhập rõ lý do xuất kho…"
                  : "Mô tả chi tiết tình trạng hàng… (không bắt buộc)"
              }
              hint={
                noteRequiredForRemoval
                  ? "Bắt buộc nhập ghi chú khi chọn lý do Khác."
                  : undefined
              }
              value={removalNote}
              error={removalErrors.note}
              onChange={(event) => {
                setRemovalNote(event.target.value);
                if (removalErrors.note) {
                  setRemovalErrors((previous) => ({
                    ...previous,
                    note: undefined,
                  }));
                }
                if (removalGeneralError) setRemovalGeneralError(null);
              }}
            />

            {removalGeneralError && (
              <p role="alert" className="text-sm text-destructive">
                {removalGeneralError}
              </p>
            )}

            <Button
              type="submit"
              variant="outline"
              disabled={busy || (tracksSerials && inStockSerials.length === 0)}
              className="min-h-11 w-full px-4 sm:min-h-9 sm:w-auto"
            >
              {submitting === "removal"
                ? "Đang lưu…"
                : tracksSerials && activeSelectedSerials.length > 0
                  ? `Xuất kho (${activeSelectedSerials.length})`
                  : "Xuất kho"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
