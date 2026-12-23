"use client";

import { CheckCircle2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { TextareaField } from "@/components/textarea-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelectOption } from "@/components/ui/native-select";
import { saveToApi } from "@/lib/api/save-to-api";

import { STOCK_REMOVAL_REASON_OPTIONS } from "../stock-labels";
import {
  MAX_STOCK_NOTE_LENGTH,
  MAX_STOCK_QUANTITY,
  MIN_STOCK_QUANTITY,
  readStockMutationErrors,
  validateStockReceipt,
  validateStockRemoval,
  type StockFieldErrors,
} from "../stock-validation";
import type { StockChangeResponse } from "../types";

type StockMovementFormsProps = {
  productId: number;
};

type SubmittingForm = null | "receipt" | "removal";

export function StockMovementForms({ productId }: StockMovementFormsProps) {
  const router = useRouter();

  const [submitting, setSubmitting] = useState<SubmittingForm>(null);

  const [receiptQuantity, setReceiptQuantity] = useState("");
  const [receiptNote, setReceiptNote] = useState("");
  const [receiptErrors, setReceiptErrors] = useState<StockFieldErrors>({});
  const [receiptGeneralError, setReceiptGeneralError] = useState<string | null>(
    null,
  );
  const [receiptFeedback, setReceiptFeedback] = useState<string | null>(null);

  const [removalQuantity, setRemovalQuantity] = useState("");
  const [removalReason, setRemovalReason] = useState("");
  const [removalNote, setRemovalNote] = useState("");
  const [removalErrors, setRemovalErrors] = useState<StockFieldErrors>({});
  const [removalGeneralError, setRemovalGeneralError] = useState<string | null>(
    null,
  );
  const [removalFeedback, setRemovalFeedback] = useState<string | null>(null);

  const receiptQuantityRef = useRef<HTMLInputElement>(null);
  const receiptNoteRef = useRef<HTMLTextAreaElement>(null);
  const removalQuantityRef = useRef<HTMLInputElement>(null);
  const removalReasonRef = useRef<HTMLSelectElement>(null);
  const removalNoteRef = useRef<HTMLTextAreaElement>(null);

  const busy = submitting !== null;
  const noteRequiredForRemoval = removalReason === "other";

  function focusReceiptError(errors: StockFieldErrors) {
    if (errors.quantity) {
      receiptQuantityRef.current?.focus();
    } else if (errors.note) {
      receiptNoteRef.current?.focus();
    }
  }

  function focusRemovalError(errors: StockFieldErrors) {
    if (errors.quantity) {
      removalQuantityRef.current?.focus();
    } else if (errors.reason) {
      removalReasonRef.current?.focus();
    } else if (errors.note) {
      removalNoteRef.current?.focus();
    }
  }

  async function handleReceiptSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setReceiptFeedback(null);
    setReceiptGeneralError(null);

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
              {submitting === "receipt" ? "Đang lưu…" : "Nhập kho"}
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
              disabled={busy}
              className="min-h-11 w-full px-4 sm:min-h-9 sm:w-auto"
            >
              {submitting === "removal" ? "Đang lưu…" : "Xuất kho"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
