"use client";

import { useState } from "react";

import { TextField } from "@/components/text-field";
import { formatPrice, type Currency } from "@/lib/format-price";

type PriceFieldProps = {
  currency: Currency;
  label: string;
  name: string;
  defaultValue?: number | string | null;
  isInvalid?: boolean;
  onValueChange?: (value: string) => void;
};

const DEFAULT_HINTS: Record<Currency, string> = {
  VND: "Nhập số, không nhập dấu chấm ngăn cách hàng nghìn.",
  USD: "Dùng dấu chấm cho số lẻ, ví dụ 52.50.",
};

const MAX_PRICE = 100_000_000_000;

export function PriceField({
  currency,
  label,
  name,
  defaultValue,
  isInvalid = false,
  onValueChange,
}: PriceFieldProps) {
  const [rawValue, setRawValue] = useState(
    defaultValue == null ? "" : String(defaultValue),
  );
  const [prevIsInvalid, setPrevIsInvalid] = useState(isInvalid);
  const [dismissedError, setDismissedError] = useState(false);

  if (isInvalid !== prevIsInvalid) {
    setPrevIsInvalid(isInvalid);
    setDismissedError(false);
  }

  const parsed = rawValue.trim() === "" ? Number.NaN : Number(rawValue);
  const hint =
    Number.isFinite(parsed) && parsed > 0
      ? formatPrice(parsed, currency)
      : DEFAULT_HINTS[currency];
  const error = isInvalid && !dismissedError ? "Giá chưa hợp lệ." : null;

  function handleChange(nextValue: string) {
    setRawValue(nextValue);
    onValueChange?.(nextValue);
    if (isInvalid) setDismissedError(true);
  }

  return (
    <TextField
      label={label}
      name={name}
      type="number"
      inputMode="decimal"
      min={currency === "VND" ? 1 : 0.01}
      max={MAX_PRICE}
      step={currency === "VND" ? 1 : 0.01}
      required
      value={rawValue}
      hint={hint}
      error={error}
      onChange={(event) => handleChange(event.target.value)}
    />
  );
}
