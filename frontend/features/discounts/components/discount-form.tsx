"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";

import { SaveBar } from "@/components/save-bar";
import { TextField } from "@/components/text-field";
import { Label } from "@/components/ui/label";
import { saveToApi } from "@/lib/api/save-to-api";
import { formatPrice } from "@/lib/format-price";
import { fromVietnamInput, toVietnamInput } from "@/lib/vietnam-time";

import { DISCOUNTS_PATH, toQueryString } from "../discount-filters";
import { readDiscountSaveErrors } from "../discount-messages";
import type {
  CategoryOption,
  Discount,
  DiscountStatus,
  PickableProduct,
  PickableProductPage,
} from "../types";
import { ProductPicker } from "./product-picker";

type DiscountFormProps =
  | {
      discount?: undefined;
      initialProducts: PickableProductPage;
      categories: CategoryOption[];
    }
  | {
      discount: Discount;
      initialProducts?: undefined;
      categories?: undefined;
    };

export function DiscountForm(props: DiscountFormProps) {
  const { discount } = props;
  const router = useRouter();
  const startNowId = useId();
  const startScheduledId = useId();

  const isRunning = discount?.status === "running";
  const initialStartInput = discount ? toVietnamInput(discount.startAt) : "";
  const initialEndInput = discount ? toVietnamInput(discount.endAt) : "";

  const [selectedProducts, setSelectedProducts] = useState<PickableProduct[]>(
    [],
  );
  const [percent, setPercent] = useState(
    discount ? String(discount.percent) : "",
  );
  const [startMode, setStartMode] = useState<"now" | "scheduled">("now");
  const [startInput, setStartInput] = useState(initialStartInput);
  const [endInput, setEndInput] = useState(initialEndInput);

  const [saving, setSaving] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [productIdsError, setProductIdsError] = useState<string | null>(null);
  const [percentError, setPercentError] = useState<string | null>(null);
  const [startAtError, setStartAtError] = useState<string | null>(null);
  const [endAtError, setEndAtError] = useState<string | null>(null);
  const [productErrors, setProductErrors] = useState<Record<number, string>>(
    {},
  );

  const parsedPercent = Number(percent.trim());
  const showHighDiscountNotice =
    /^\d+$/.test(percent.trim()) && parsedPercent > 50 && parsedPercent <= 99;

  const cancelHref = discount
    ? `${DISCOUNTS_PATH}${toQueryString({
        status: discount.status,
        search: "",
        page: 1,
      })}`
    : DISCOUNTS_PATH;

  function handleSelectedProductsChange(next: PickableProduct[]) {
    setSelectedProducts(next);
    if (productIdsError && next.length > 0) {
      setProductIdsError(null);
    }
    if (Object.keys(productErrors).length > 0) {
      const remainingIds = new Set(next.map((item) => item.id));
      const filtered: Record<number, string> = {};
      for (const [idText, message] of Object.entries(productErrors)) {
        const id = Number(idText);
        if (remainingIds.has(id)) {
          filtered[id] = message;
        }
      }
      setProductErrors(filtered);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    let nextProductIdsError: string | null = null;
    let nextPercentError: string | null = null;
    let nextStartAtError: string | null = null;
    let nextEndAtError: string | null = null;

    if (!discount && selectedProducts.length === 0) {
      nextProductIdsError = "Vui lòng chọn ít nhất một sản phẩm.";
    }

    const trimmedPercent = percent.trim();
    const numericPercent = Number(trimmedPercent);
    if (
      !isRunning &&
      (!/^\d+$/.test(trimmedPercent) ||
        numericPercent < 1 ||
        numericPercent > 99)
    ) {
      nextPercentError = "Phần trăm giảm phải là số nguyên từ 1 đến 99.";
    }

    const needsStartInput =
      (!discount && startMode === "scheduled") || (discount && !isRunning);
    if (needsStartInput && !startInput) {
      nextStartAtError = "Vui lòng chọn giờ bắt đầu.";
    }

    if (!endInput) {
      nextEndAtError = "Vui lòng chọn giờ kết thúc.";
    }

    // Keep the original ISO value when unchanged so seconds are preserved for running sales.
    const startAt = discount
      ? isRunning || startInput === initialStartInput
        ? discount.startAt
        : fromVietnamInput(startInput)
      : startMode === "now"
        ? null
        : startInput
          ? fromVietnamInput(startInput)
          : null;

    const endAt = discount
      ? endInput === initialEndInput
        ? discount.endAt
        : fromVietnamInput(endInput)
      : endInput
        ? fromVietnamInput(endInput)
        : "";

    if (!nextEndAtError && endAt) {
      const endMs = Date.parse(endAt);
      if (startAt !== null && !nextStartAtError) {
        if (endMs <= Date.parse(startAt)) {
          nextEndAtError = "Giờ kết thúc phải sau giờ bắt đầu.";
        }
      }
      if (!nextEndAtError && (startAt === null || isRunning)) {
        if (endMs <= Date.now()) {
          nextEndAtError = "Giờ kết thúc phải sau thời điểm hiện tại.";
        }
      }
    }

    if (
      nextProductIdsError ||
      nextPercentError ||
      nextStartAtError ||
      nextEndAtError
    ) {
      setProductIdsError(nextProductIdsError);
      setPercentError(nextPercentError);
      setStartAtError(nextStartAtError);
      setEndAtError(nextEndAtError);
      setProductErrors({});
      setGeneralError("Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.");
      return;
    }

    setSaving(true);
    setGeneralError(null);
    setProductIdsError(null);
    setPercentError(null);
    setStartAtError(null);
    setEndAtError(null);
    setProductErrors({});

    const result = discount
      ? await saveToApi("PUT", `/api/admin/discounts/${discount.id}`, {
          percent: isRunning ? discount.percent : numericPercent,
          startAt,
          endAt,
        })
      : await saveToApi<number[]>("POST", "/api/admin/discounts", {
          productIds: selectedProducts.map((item) => item.id),
          percent: numericPercent,
          startAt,
          endAt,
        });

    if (result.status === "saved") {
      const targetStatus: DiscountStatus = discount
        ? discount.status
        : startMode === "now"
          ? "running"
          : "upcoming";
      // Replacing keeps the saved form out of the browser's history.
      router.replace(
        `${DISCOUNTS_PATH}${toQueryString({
          status: targetStatus,
          search: "",
          page: 1,
        })}`,
      );
      return;
    }

    const mapped = readDiscountSaveErrors(result);
    setGeneralError(mapped.general);
    setProductIdsError(mapped.productIds);
    setPercentError(mapped.percent);
    setStartAtError(mapped.startAt);
    setEndAtError(mapped.endAt);
    setProductErrors(mapped.products);
    setSaving(false);
  }

  const editProductError = discount
    ? (productErrors[discount.productId] ?? null)
    : null;

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="font-heading text-2xl font-semibold">
        {discount ? "Sửa khuyến mãi" : "Tạo khuyến mãi"}
      </h1>

      <form
        method="post"
        noValidate
        onSubmit={handleSubmit}
        className="space-y-6"
      >
        <fieldset className="space-y-4 rounded-lg border border-border p-4">
          <legend className="px-1 text-sm font-medium">Sản phẩm</legend>
          {props.discount ? (
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                {props.discount.imageUrl ? (
                  <Image
                    src={props.discount.imageUrl}
                    alt=""
                    width={48}
                    height={48}
                    className="size-12 shrink-0 rounded-md bg-muted object-contain"
                  />
                ) : (
                  <div
                    className="size-12 shrink-0 rounded-md bg-muted"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <p className="font-medium">{props.discount.productName}</p>
                  <p className="text-sm text-muted-foreground">
                    {props.discount.sku}
                  </p>
                  {props.discount.priceVnd !== null &&
                    props.discount.priceUsd !== null && (
                      <p className="text-xs text-muted-foreground">
                        {formatPrice(props.discount.priceVnd, "VND")} ·{" "}
                        {formatPrice(props.discount.priceUsd, "USD")}
                      </p>
                    )}
                </div>
              </div>
              {editProductError && (
                <p role="alert" className="text-sm text-destructive">
                  {editProductError}
                </p>
              )}
            </div>
          ) : (
            <ProductPicker
              initialPage={props.initialProducts}
              categories={props.categories}
              selected={selectedProducts}
              onChange={handleSelectedProductsChange}
              productErrors={productErrors}
              error={productIdsError}
              disabled={saving}
            />
          )}
        </fieldset>

        <fieldset className="space-y-4 rounded-lg border border-border p-4">
          <legend className="px-1 text-sm font-medium">
            Mức giảm và thời gian
          </legend>

          <div className="space-y-2">
            <TextField
              label="Phần trăm giảm"
              name="percent"
              type="number"
              inputMode="numeric"
              min={1}
              max={99}
              step={1}
              required
              disabled={isRunning || saving}
              value={percent}
              hint={
                isRunning
                  ? "Đợt giảm giá đang chạy nên không sửa được phần trăm giảm."
                  : "Số nguyên từ 1 đến 99."
              }
              error={percentError}
              onChange={(event) => {
                setPercent(event.target.value);
                if (percentError) setPercentError(null);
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

          {!discount && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Thời điểm bắt đầu</p>
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <input
                    id={startNowId}
                    type="radio"
                    name="startMode"
                    value="now"
                    checked={startMode === "now"}
                    disabled={saving}
                    onChange={() => {
                      setStartMode("now");
                      setStartAtError(null);
                    }}
                    className="size-4 accent-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  />
                  <Label htmlFor={startNowId}>Bắt đầu ngay</Label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id={startScheduledId}
                    type="radio"
                    name="startMode"
                    value="scheduled"
                    checked={startMode === "scheduled"}
                    disabled={saving}
                    onChange={() => setStartMode("scheduled")}
                    className="size-4 accent-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  />
                  <Label htmlFor={startScheduledId}>Hẹn giờ</Label>
                </div>
              </div>
            </div>
          )}

          {(discount || startMode === "scheduled") && (
            <TextField
              label="Giờ bắt đầu"
              name="startAt"
              type="datetime-local"
              required
              disabled={isRunning || saving}
              value={startInput}
              hint={
                isRunning
                  ? "Giờ Việt Nam. Đợt giảm giá đang chạy nên không sửa được giờ bắt đầu."
                  : "Giờ Việt Nam"
              }
              error={startAtError}
              onChange={(event) => {
                setStartInput(event.target.value);
                if (startAtError) setStartAtError(null);
              }}
            />
          )}

          <TextField
            label="Giờ kết thúc"
            name="endAt"
            type="datetime-local"
            required
            disabled={saving}
            value={endInput}
            hint="Giờ Việt Nam"
            error={endAtError}
            onChange={(event) => {
              setEndInput(event.target.value);
              if (endAtError) setEndAtError(null);
            }}
          />
        </fieldset>

        <SaveBar saving={saving} error={generalError} cancelHref={cancelHref} />
      </form>
    </div>
  );
}
