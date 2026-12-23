"use client";

import { CheckCircle2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { saveToApi } from "@/lib/api/save-to-api";

import {
  MAX_LOW_STOCK_LEVEL,
  readLowStockLevelErrors,
  validateLowStockLevel,
} from "../stock-validation";
import type { LowStockLevelResponse } from "../types";

type LowStockLevelFormProps = {
  productId: number;
  initialLowStockLevel: number | null;
};

function toInputText(value: number | null): string {
  return value === null ? "" : String(value);
}

export function LowStockLevelForm({
  productId,
  initialLowStockLevel,
}: LowStockLevelFormProps) {
  const router = useRouter();
  const [prevInitial, setPrevInitial] = useState(initialLowStockLevel);
  const [value, setValue] = useState(() => toInputText(initialLowStockLevel));
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  if (initialLowStockLevel !== prevInitial) {
    setPrevInitial(initialLowStockLevel);
    setValue(toInputText(initialLowStockLevel));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setFeedback(null);
    setGeneralError(null);

    const validated = validateLowStockLevel(value);
    if (!validated.ok) {
      setFieldError(validated.error);
      inputRef.current?.focus();
      return;
    }

    setFieldError(null);
    setSaving(true);

    const result = await saveToApi<LowStockLevelResponse>(
      "PUT",
      `/api/admin/stock/${productId}/low-stock-level`,
      { lowStockLevel: validated.value },
    );

    setSaving(false);

    if (result.status === "saved") {
      setFieldError(null);
      setGeneralError(null);
      setFeedback(
        validated.value === null
          ? "Đã tắt cảnh báo tồn thấp."
          : `Đã lưu ngưỡng cảnh báo tồn thấp: ${validated.value}.`,
      );
      router.refresh();
      return;
    }

    const mapped = readLowStockLevelErrors(result);
    if (mapped.lowStockLevel) {
      setFieldError(mapped.lowStockLevel);
      inputRef.current?.focus();
    }
    setGeneralError(mapped.general);
  }

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Ngưỡng cảnh báo tồn thấp</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          method="post"
          noValidate
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          <p className="text-sm text-muted-foreground">
            Mỗi sáng 7 giờ cửa hàng nhận email liệt kê hàng có tồn bằng hoặc
            dưới ngưỡng.
          </p>

          {feedback && (
            <p
              role="status"
              aria-live="polite"
              className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
            >
              <CheckCircle2Icon
                className="size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{feedback}</span>
            </p>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1 sm:max-w-xs">
              <TextField
                ref={inputRef}
                label="Ngưỡng tồn thấp"
                name="lowStockLevel"
                type="number"
                inputMode="numeric"
                min={0}
                max={MAX_LOW_STOCK_LEVEL}
                step={1}
                disabled={saving}
                placeholder="Để trống để tắt cảnh báo"
                hint="Số nguyên từ 0 đến 1.000.000. Để trống để tắt cảnh báo."
                value={value}
                error={fieldError}
                className="min-h-11 sm:min-h-9"
                onChange={(event) => {
                  setValue(event.target.value);
                  if (fieldError) setFieldError(null);
                  if (generalError) setGeneralError(null);
                  if (feedback) setFeedback(null);
                }}
              />
            </div>

            <div className="sm:pt-5.5">
              <Button
                type="submit"
                disabled={saving}
                className="min-h-11 w-full px-4 sm:min-h-9 sm:w-auto"
              >
                {saving ? "Đang lưu…" : "Lưu ngưỡng"}
              </Button>
            </div>
          </div>

          {generalError && (
            <p role="alert" className="text-sm text-destructive">
              {generalError}
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
