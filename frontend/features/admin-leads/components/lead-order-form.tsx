"use client";

import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  PlusIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";

import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { TextareaField } from "@/components/textarea-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelectOption } from "@/components/ui/native-select";
import { formatPrice } from "@/lib/format-price";
import { cn } from "@/lib/utils";

import {
  type CountryOption,
  getCurrencyForCountry,
  normalizeCountryCode,
} from "../countries";
import { createOrderFromLead } from "../lead-api";
import { LEADS_PATH } from "../lead-filters";
import { readLeadOrderErrors } from "../lead-messages";
import {
  buildLeadOrderBody,
  calculateLeadOrderEstimate,
  formatUnitPricePreview,
  MAX_LINE_QUANTITY,
  MIN_LINE_QUANTITY,
  resolveLeadOrderRequest,
  type LeadOrderDraft,
  type LeadOrderFieldErrors,
  type LeadOrderLineDraft,
  type RequestIdEntry,
} from "../lead-order-payload";
import type { LeadDetail, LeadPaymentMethod, OrderProduct } from "../types";
import { VIETNAM_PROVINCES } from "../vietnam-provinces";
import { OrderProductSearch } from "./order-product-search";

type LeadOrderFormProps = {
  lead: LeadDetail;
  initialProduct: OrderProduct | null;
  missingInitialProduct: boolean;
  /** Built on the server by getCountryOptionsVi, so the names match after hydration. */
  countries: readonly CountryOption[];
};

const EMPTY_FIELD_ERRORS: LeadOrderFieldErrors = { lineErrors: {} };

function generateRequestId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function clampInitialQuantity(quantity: number | null): string {
  if (quantity === null || !Number.isFinite(quantity)) return "1";
  const clamped = Math.min(
    MAX_LINE_QUANTITY,
    Math.max(MIN_LINE_QUANTITY, Math.round(quantity)),
  );
  return String(clamped);
}

export function LeadOrderForm({
  lead,
  initialProduct,
  missingInitialProduct,
  countries,
}: LeadOrderFormProps) {
  const router = useRouter();
  const bankTransferId = useId();
  const codId = useId();
  const lineSeqRef = useRef(1);
  const requestIdRef = useRef<RequestIdEntry | null>(null);

  const initialCountry = normalizeCountryCode(lead.countryCode);

  const [customerName, setCustomerName] = useState(lead.name);
  const [phone, setPhone] = useState(lead.phone ?? "");
  const [email, setEmail] = useState(lead.email ?? "");
  const [countryCode, setCountryCode] = useState(initialCountry);
  const [province, setProvince] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<LeadPaymentMethod>(
    initialCountry === "VN" ? "cashOnDelivery" : "bankTransfer",
  );
  const [lines, setLines] = useState<LeadOrderLineDraft[]>(() => [
    {
      lineId: "line-1",
      product: initialProduct,
      quantity: clampInitialQuantity(lead.quantity),
      unitPriceInput: "",
    },
  ]);

  const [saving, setSaving] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [outdated, setOutdated] = useState(false);
  const [alreadyConverted, setAlreadyConverted] = useState(false);
  const [fieldErrors, setFieldErrors] =
    useState<LeadOrderFieldErrors>(EMPTY_FIELD_ERRORS);

  const isVietnam = countryCode === "VN";
  const currency = getCurrencyForCountry(countryCode);
  const currencySymbol = currency === "VND" ? "₫" : "$";
  const estimate = calculateLeadOrderEstimate(lines, currency);

  function clearTopError(key: keyof Omit<LeadOrderFieldErrors, "lineErrors">) {
    if (fieldErrors[key]) {
      setFieldErrors((previous) => {
        const next = { ...previous };
        delete next[key];
        return next;
      });
    }
    if (generalError) setGeneralError(null);
  }

  function clearLineError(index: number) {
    if (fieldErrors.lineErrors[index]) {
      setFieldErrors((previous) => {
        const nextLineErrors = { ...previous.lineErrors };
        delete nextLineErrors[index];
        return { ...previous, lineErrors: nextLineErrors };
      });
    }
    if (generalError) setGeneralError(null);
  }

  function handleCountryChange(nextCountry: string) {
    setCountryCode(nextCountry);
    clearTopError("countryCode");
    clearTopError("province");

    if (nextCountry === "VN") {
      if (province && !VIETNAM_PROVINCES.some((item) => item === province)) {
        setProvince("");
      }
    } else {
      setPaymentMethod("bankTransfer");
    }
  }

  function handleAddLine() {
    const nextId = `line-${++lineSeqRef.current}`;
    setLines((current) => [
      ...current,
      {
        lineId: nextId,
        product: null,
        quantity: "1",
        unitPriceInput: "",
      },
    ]);
    clearTopError("items");
  }

  function handleRemoveLine(lineId: string) {
    setLines((current) =>
      current.length > 1
        ? current.filter((line) => line.lineId !== lineId)
        : current,
    );
    setFieldErrors((previous) => ({ ...previous, lineErrors: {} }));
  }

  function handleUpdateLine(
    index: number,
    updater: (line: LeadOrderLineDraft) => LeadOrderLineDraft,
  ) {
    setLines((current) =>
      current.map((line, lineIndex) =>
        lineIndex === index ? updater(line) : line,
      ),
    );
    clearLineError(index);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const draft: LeadOrderDraft = {
      customerName,
      phone,
      email,
      countryCode,
      province,
      address,
      note,
      paymentMethod,
      lines,
    };

    const built = buildLeadOrderBody(draft, lead.version);
    if (!built.ok) {
      setFieldErrors(built.errors);
      setGeneralError("Thông tin đơn hàng chưa hợp lệ. Vui lòng kiểm tra lại.");
      setOutdated(false);
      setAlreadyConverted(false);
      return;
    }

    const { request, entry } = resolveLeadOrderRequest(
      built.body,
      requestIdRef.current,
      generateRequestId,
    );
    requestIdRef.current = entry;

    setSaving(true);
    setGeneralError(null);
    setOutdated(false);
    setAlreadyConverted(false);
    setFieldErrors(EMPTY_FIELD_ERRORS);

    const result = await createOrderFromLead(lead.id, request);
    if (result.status === "saved") {
      router.replace(`/admin/orders/${result.data.id}`);
      return;
    }

    const mapped = readLeadOrderErrors(result);
    setGeneralError(mapped.general);
    setOutdated(mapped.outdated);
    setAlreadyConverted(mapped.alreadyConverted);
    setFieldErrors(mapped.fields);
    setSaving(false);
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-2">
        <Link
          href={`${LEADS_PATH}/${lead.id}`}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "-ml-2 min-h-10 gap-1.5 sm:min-h-8",
          )}
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          Quay lại yêu cầu báo giá
        </Link>
        <h1 className="font-heading text-2xl font-semibold">
          Tạo đơn hàng từ yêu cầu báo giá
        </h1>
        <p className="text-sm text-muted-foreground">
          Đơn hàng sẽ liên kết với yêu cầu của{" "}
          <span className="font-medium text-foreground">{lead.name}</span>. Đơn
          vị tiền tệ theo quốc gia giao hàng:{" "}
          <span className="font-semibold text-foreground">{currency}</span>.
        </p>
      </div>

      {missingInitialProduct && lead.product && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
        >
          <AlertTriangleIcon
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>
            Sản phẩm khách hỏi ({lead.product.sku} — {lead.product.name}) hiện
            đang ẩn hoặc không còn bán. Vui lòng chọn sản phẩm đang bán bên
            dưới.
          </span>
        </div>
      )}

      <form
        method="post"
        noValidate
        onSubmit={handleSubmit}
        className="space-y-6"
      >
        <Card className="overflow-visible">
          <CardHeader>
            <CardTitle>Sản phẩm trong đơn</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {fieldErrors.items && (
              <p role="alert" className="text-sm text-destructive">
                {fieldErrors.items}
              </p>
            )}

            <div className="space-y-4">
              {lines.map((line, index) => {
                const lineError = fieldErrors.lineErrors[index];
                const pricePreview = line.product?.isQuoteOnly
                  ? formatUnitPricePreview(line.unitPriceInput, currency)
                  : null;

                return (
                  <div
                    key={line.lineId}
                    className="space-y-3 rounded-lg border border-border p-3 sm:p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">
                        Dòng {index + 1}
                      </span>
                      {lines.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={saving}
                          onClick={() => handleRemoveLine(line.lineId)}
                          aria-label={`Xóa dòng ${index + 1}`}
                          className="min-h-10 gap-1 text-destructive hover:text-destructive sm:min-h-8"
                        >
                          <Trash2Icon className="size-4" aria-hidden="true" />
                          Xóa
                        </Button>
                      )}
                    </div>

                    <OrderProductSearch
                      selectedProduct={line.product}
                      currency={currency}
                      disabled={saving}
                      error={lineError?.productId}
                      onSelect={(nextProduct) =>
                        handleUpdateLine(index, (previous) => ({
                          ...previous,
                          product: nextProduct,
                          unitPriceInput: nextProduct?.isQuoteOnly
                            ? previous.unitPriceInput
                            : "",
                        }))
                      }
                    />

                    <div className="grid gap-3 sm:grid-cols-2">
                      <TextField
                        label="Số lượng"
                        name={`quantity-${line.lineId}`}
                        type="number"
                        inputMode="numeric"
                        min={MIN_LINE_QUANTITY}
                        max={MAX_LINE_QUANTITY}
                        step={1}
                        required
                        disabled={saving}
                        value={line.quantity}
                        error={lineError?.quantity}
                        className="min-h-10 sm:min-h-8"
                        onChange={(event) =>
                          handleUpdateLine(index, (previous) => ({
                            ...previous,
                            quantity: event.target.value,
                          }))
                        }
                      />

                      {line.product?.isQuoteOnly && (
                        <TextField
                          label={`Giá thỏa thuận (${currencySymbol})`}
                          name={`unitPrice-${line.lineId}`}
                          type="text"
                          inputMode={currency === "VND" ? "numeric" : "decimal"}
                          required
                          disabled={saving}
                          value={line.unitPriceInput}
                          placeholder={
                            currency === "VND"
                              ? "Ví dụ: 5500000"
                              : "Ví dụ: 249.50"
                          }
                          hint={
                            pricePreview
                              ? `Đơn giá: ${pricePreview}`
                              : currency === "VND"
                                ? "Nhập số nguyên VND lớn hơn 0."
                                : "Nhập giá USD lớn hơn 0 (tối đa 2 số lẻ)."
                          }
                          error={lineError?.unitPrice}
                          className="min-h-10 sm:min-h-8"
                          onChange={(event) =>
                            handleUpdateLine(index, (previous) => ({
                              ...previous,
                              unitPriceInput: event.target.value,
                            }))
                          }
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={handleAddLine}
                className="min-h-10 gap-1.5 sm:min-h-8"
              >
                <PlusIcon className="size-4" aria-hidden="true" />
                Thêm sản phẩm
              </Button>
            </div>

            <div className="space-y-1 rounded-lg border border-border bg-muted/30 p-3 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-medium">Tạm tính</span>
                <span className="text-base font-semibold tabular-nums">
                  {formatPrice(estimate.amount, estimate.currency)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Đây chỉ là số tạm tính tham khảo (chưa gồm phí vận chuyển). Giá
                sản phẩm niêm yết, khuyến mãi và tổng tiền chính thức do hệ
                thống tính khi tạo đơn.
                {estimate.hasIncompleteLine
                  ? " Một số dòng chưa đủ thông tin nên chưa được cộng vào tạm tính."
                  : ""}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Thông tin người nhận và giao hàng</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <TextField
              label="Tên khách hàng"
              name="customerName"
              type="text"
              required
              maxLength={150}
              disabled={saving}
              value={customerName}
              error={fieldErrors.customerName}
              className="min-h-10 sm:min-h-8"
              onChange={(event) => {
                setCustomerName(event.target.value);
                clearTopError("customerName");
              }}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Số điện thoại"
                name="phone"
                type="tel"
                inputMode="tel"
                required
                maxLength={30}
                disabled={saving}
                value={phone}
                error={fieldErrors.phone}
                className="min-h-10 sm:min-h-8"
                onChange={(event) => {
                  setPhone(event.target.value);
                  clearTopError("phone");
                }}
              />

              <TextField
                label="Email (không bắt buộc)"
                name="email"
                type="email"
                maxLength={150}
                disabled={saving}
                value={email}
                error={fieldErrors.email}
                className="min-h-10 sm:min-h-8"
                onChange={(event) => {
                  setEmail(event.target.value);
                  clearTopError("email");
                }}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label="Quốc gia giao hàng"
                name="countryCode"
                required
                disabled={saving}
                value={countryCode}
                hint={`Tiền tệ của đơn hàng: ${currency}.`}
                error={fieldErrors.countryCode}
                className="[&_select]:min-h-10 sm:[&_select]:min-h-8"
                onChange={(event) => handleCountryChange(event.target.value)}
              >
                {countries.map((country) => (
                  <NativeSelectOption key={country.code} value={country.code}>
                    {country.name}
                  </NativeSelectOption>
                ))}
              </SelectField>

              {isVietnam ? (
                <SelectField
                  label="Tỉnh / Thành phố"
                  name="province"
                  required
                  disabled={saving}
                  value={province}
                  error={fieldErrors.province}
                  className="[&_select]:min-h-10 sm:[&_select]:min-h-8"
                  onChange={(event) => {
                    setProvince(event.target.value);
                    clearTopError("province");
                  }}
                >
                  <NativeSelectOption value="">
                    Chọn tỉnh / thành phố
                  </NativeSelectOption>
                  {VIETNAM_PROVINCES.map((item) => (
                    <NativeSelectOption key={item} value={item}>
                      {item}
                    </NativeSelectOption>
                  ))}
                </SelectField>
              ) : (
                <TextField
                  label="Tỉnh / Bang / Thành phố"
                  name="province"
                  type="text"
                  required
                  maxLength={100}
                  disabled={saving}
                  value={province}
                  error={fieldErrors.province}
                  className="min-h-10 sm:min-h-8"
                  onChange={(event) => {
                    setProvince(event.target.value);
                    clearTopError("province");
                  }}
                />
              )}
            </div>

            <TextareaField
              label="Địa chỉ cụ thể"
              name="address"
              rows={2}
              required
              maxLength={300}
              disabled={saving}
              placeholder="Số nhà, tên đường, phường / xã…"
              value={address}
              error={fieldErrors.address}
              onChange={(event) => {
                setAddress(event.target.value);
                clearTopError("address");
              }}
            />

            <TextareaField
              label="Ghi chú giao hàng (không bắt buộc)"
              name="note"
              rows={2}
              maxLength={1000}
              disabled={saving}
              value={note}
              error={fieldErrors.note}
              onChange={(event) => {
                setNote(event.target.value);
                clearTopError("note");
              }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Phương thức thanh toán</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <label
                htmlFor={bankTransferId}
                className="flex min-h-10 cursor-pointer items-start gap-3 rounded-lg border border-border p-3 has-[:checked]:border-primary has-[:checked]:bg-primary/5"
              >
                <input
                  id={bankTransferId}
                  type="radio"
                  name="paymentMethod"
                  value="bankTransfer"
                  checked={paymentMethod === "bankTransfer"}
                  disabled={saving}
                  onChange={() => {
                    setPaymentMethod("bankTransfer");
                    clearTopError("paymentMethod");
                  }}
                  className="mt-1 size-4 accent-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                />
                <span className="space-y-0.5 text-sm">
                  <span className="block font-medium">
                    Chuyển khoản ngân hàng
                  </span>
                  <span className="block text-muted-foreground">
                    {isVietnam
                      ? "Hiển thị tài khoản và mã VietQR của cửa hàng cho khách chuyển khoản."
                      : "Đơn quốc tế không dùng VietQR; nhân viên hướng dẫn khách chuyển khoản quốc tế theo thỏa thuận."}
                  </span>
                </span>
              </label>

              <label
                htmlFor={codId}
                className="flex min-h-10 cursor-pointer items-start gap-3 rounded-lg border border-border p-3 has-[:checked]:border-primary has-[:checked]:bg-primary/5"
              >
                <input
                  id={codId}
                  type="radio"
                  name="paymentMethod"
                  value="cashOnDelivery"
                  checked={paymentMethod === "cashOnDelivery"}
                  disabled={saving}
                  onChange={() => {
                    setPaymentMethod("cashOnDelivery");
                    clearTopError("paymentMethod");
                  }}
                  className="mt-1 size-4 accent-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                />
                <span className="space-y-0.5 text-sm">
                  <span className="block font-medium">
                    Thanh toán khi nhận hàng (COD)
                  </span>
                  <span className="block text-muted-foreground">
                    {isVietnam
                      ? "Khách thanh toán khi nhận hàng tại Việt Nam."
                      : "Chỉ chọn cho đơn quốc tế nếu đã thống nhất phương thức thu hộ trực tiếp với đơn vị vận chuyển."}
                  </span>
                </span>
              </label>
            </div>

            {fieldErrors.paymentMethod && (
              <p role="alert" className="text-sm text-destructive">
                {fieldErrors.paymentMethod}
              </p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-3">
          {outdated && generalError && (
            <div
              role="alert"
              className="space-y-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
            >
              <p className="font-medium">{generalError}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setOutdated(false);
                  setGeneralError(null);
                  router.refresh();
                }}
                className="min-h-10 gap-1.5 sm:min-h-8"
              >
                <RefreshCwIcon className="size-4" aria-hidden="true" />
                Tải lại trang
              </Button>
            </div>
          )}

          {alreadyConverted && generalError && (
            <div
              role="alert"
              className="space-y-3 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
            >
              <p className="font-medium">{generalError}</p>
              <Link
                href={`${LEADS_PATH}/${lead.id}`}
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "min-h-10 sm:min-h-8",
                )}
              >
                Xem lại yêu cầu báo giá
              </Link>
            </div>
          )}

          {!outdated && !alreadyConverted && generalError && (
            <p role="alert" className="text-sm text-destructive">
              {generalError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="submit"
              disabled={saving}
              className="min-h-10 px-5 sm:min-h-8"
            >
              {saving ? "Đang tạo đơn…" : "Tạo đơn hàng"}
            </Button>
            <Link
              href={`${LEADS_PATH}/${lead.id}`}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-h-10 px-4 sm:min-h-8",
              )}
            >
              Hủy
            </Link>
          </div>
        </div>
      </form>
    </div>
  );
}
