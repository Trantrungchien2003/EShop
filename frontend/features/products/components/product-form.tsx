"use client";
import { resellerInputs, filledPrices } from "../reseller-prices";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import type { PriceTier } from "@/lib/catalog/price-tiers";
import { NameSlugFields } from "@/components/name-slug-fields";
import { SaveBar } from "@/components/save-bar";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { TextareaField } from "@/components/textarea-field";
import { Label } from "@/components/ui/label";
import { NativeSelectOption } from "@/components/ui/native-select";
import { VisibleField } from "@/components/visible-field";
import { getSaveErrorMessage, saveToApi } from "@/lib/api/save-to-api";

import { readProductFieldErrors, readSlugError } from "../product-errors";
import { PRODUCTS_PATH } from "../product-filters";
import {
  buildDraftRequest,
  draftError,
  draftWarning,
  type DescriptionDraft,
} from "../description-draft";
import { toSpecRows, type SpecRow } from "../spec-rows";
import type { Option, Product } from "../types";
import { PriceField } from "./price-field";
import { SpecsFields } from "./specs-fields";

type ProductFormProps = {
  /** Missing when adding a product. */
  product?: Product;
  categories: Option[];
  brands: Option[];
  draftAvailable: boolean;
};

const SKU_PATTERN = "[A-Za-z0-9]+([._\\-][A-Za-z0-9]+)*";
const SKU_RULE = "Chữ không dấu, số và các dấu . _ -";

export function ProductForm({
  product,
  categories,
  brands,
  draftAvailable,
}: ProductFormProps) {
  const router = useRouter();
  const quoteOnlyId = useId();
  const quoteOnlyHintId = `${quoteOnlyId}-hint`;
  const quoteOnlyErrorId = `${quoteOnlyId}-error`;
  const tracksSerialsId = useId();
  const tracksSerialsHintId = `${tracksSerialsId}-hint`;
  const tracksSerialsErrorId = `${tracksSerialsId}-error`;

  const stockRef = useRef<HTMLInputElement>(null);
  const tracksSerialsRef = useRef<HTMLInputElement>(null);

  const [descriptions, setDescriptions] = useState({
    vi: product?.vi.description ?? "",
    en: product?.en.description ?? "",
  });
  const [drafting, setDrafting] = useState(false);
  const [draftFailure, setDraftFailure] = useState<string | null>(null);
  const [unsupported, setUnsupported] = useState<string[] | null>(null);
  const warning = draftWarning(unsupported ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicateFields, setDuplicateFields] = useState<string[]>([]);
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const [stock, setStock] = useState(String(product?.stock ?? 0));
  const [tracksSerials, setTracksSerials] = useState(
    product?.tracksSerials ?? false,
  );
  const [stockError, setStockError] = useState<string | null>(null);
  const [tracksSerialsError, setTracksSerialsError] = useState<string | null>(
    null,
  );
  const [isQuoteOnly, setIsQuoteOnly] = useState(product?.isQuoteOnly ?? false);
  const [priceVnd, setPriceVnd] = useState(
    product?.priceVnd != null ? String(product.priceVnd) : "",
  );
  const [tiers, setTiers] = useState(() =>
    (product?.priceTiers ?? []).map((tier, id) => ({
      id,
      currencyCode: tier.currencyCode,
      minQuantity: String(tier.minQuantity),
      price: String(tier.price),
    })),
  );
  const [resellerRows, setResellerRows] = useState(() =>
    resellerInputs(product?.resellerPrices ?? []),
  );
  const resellerPrices = filledPrices(resellerRows);
  const nextTierId = useRef(tiers.length);
  const [priceUsd, setPriceUsd] = useState(
    product?.priceUsd != null ? String(product.priceUsd) : "",
  );
  const [specRows, setSpecRows] = useState<SpecRow[]>(() =>
    product ? toSpecRows(product.specs) : [],
  );

  const defaultBrandId = product
    ? String(product.brandId)
    : brands.length === 1 && brands[0]
      ? String(brands[0].id)
      : "";

  const isQuoteOnlyInvalid = invalidFields.includes("isQuoteOnly");
  const isVideoUrlInvalid = invalidFields.includes("videoUrl");
  const invalidSpecKeys = invalidFields
    .filter((field) => field.startsWith("specs."))
    .map((field) => field.slice("specs.".length));

  function handleSkuChange() {
    if (duplicateFields.includes("sku")) {
      setDuplicateFields((fields) => fields.filter((field) => field !== "sku"));
    }
  }

  function handleStockChange(value: string) {
    if (tracksSerials) return;
    setStock(value);
    if (stockError) setStockError(null);
  }

  function handleTracksSerialsChange(checked: boolean) {
    setTracksSerials(checked);
    if (checked && !product) {
      setStock("0");
      setStockError(null);
    }
    if (tracksSerialsError) {
      setTracksSerialsError(null);
    }
  }

  function handleVideoUrlChange() {
    if (isVideoUrlInvalid) {
      setInvalidFields((fields) =>
        fields.filter((field) => field !== "videoUrl"),
      );
    }
  }

  function handleQuoteOnlyChange(checked: boolean) {
    setIsQuoteOnly(checked);
    if (isQuoteOnlyInvalid) {
      setInvalidFields((fields) =>
        fields.filter((field) => field !== "isQuoteOnly"),
      );
    }
  }

  function handleSpecsChange(nextRows: SpecRow[]) {
    setSpecRows(nextRows);
    if (invalidSpecKeys.length > 0) {
      setInvalidFields((fields) =>
        fields.filter((field) => !field.startsWith("specs.")),
      );
    }
  }

  async function writeDraft(form: HTMLFormElement) {
    if (
      (descriptions.vi || descriptions.en) &&
      !window.confirm("Thay mô tả hiện có bằng bản nháp của AI?")
    )
      return;
    setDrafting(true);
    setDraftFailure(null);
    try {
      const response = await fetch("/api/admin/products/description-draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildDraftRequest(new FormData(form), specRows)),
      });
      if (!response.ok) {
        const problem =
          response.status === 400
            ? await response.json().catch(() => null)
            : null;
        setDraftFailure(
          draftError(response.status, Object.keys(problem?.errors ?? {})),
        );
        return;
      }
      const draft: DescriptionDraft = await response.json();
      setDescriptions({ vi: draft.vi, en: draft.en });
      setUnsupported(draft.unsupportedNumbers);
    } catch {
      setDraftFailure(draftError(503));
    } finally {
      setDrafting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (drafting) return;
    setSaving(true);
    setError(null);
    setDuplicateFields([]);
    setInvalidFields([]);
    setStockError(null);
    setTracksSerialsError(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const facts = buildDraftRequest(formData, specRows);
    const quoteOnly = facts.isQuoteOnly;
    const body = {
      ...facts,
      stock: Number(stock),
      tracksSerials,
      isActive: formData.has("isActive"),
      priceVnd: quoteOnly ? null : Number(formData.get("priceVnd")),
      resellerPrices: quoteOnly ? [] : resellerPrices,
      priceTiers: quoteOnly
        ? []
        : tiers.map(({ currencyCode, minQuantity, price }) => ({
            currencyCode,
            minQuantity: Number(minQuantity),
            price: Number(price),
          })),
      priceUsd: quoteOnly ? null : Number(formData.get("priceUsd")),
      videoUrl: String(formData.get("videoUrl") ?? "").trim() || null,
      vi: {
        ...facts.vi,
        slug: String(formData.get("vi.slug") ?? ""),
        description: String(formData.get("vi.description") ?? ""),
        compatibility: String(formData.get("vi.compatibility") ?? ""),
      },
      en: {
        ...facts.en,
        slug: String(formData.get("en.slug") ?? ""),
        description: String(formData.get("en.description") ?? ""),
        compatibility: String(formData.get("en.compatibility") ?? ""),
      },
      version: product?.version ?? null,
    };

    const result = product
      ? await saveToApi<Product>(
          "PUT",
          `/api/admin/products/${product.id}`,
          body,
        )
      : await saveToApi<Product>("POST", "/api/admin/products", body);

    if (result.status === "saved") {
      // Replacing keeps the saved form out of the browser's history.
      router.replace(
        !product && result.data
          ? `${PRODUCTS_PATH}/${result.data.id}`
          : PRODUCTS_PATH,
      );
      return;
    }

    setError(getSaveErrorMessage(result));
    if (result.status === "duplicate") {
      setDuplicateFields(result.fields);
    }
    if (result.status === "invalid") {
      const mapped = readProductFieldErrors(result.errors, {
        isNew: !product,
        tracksSerials,
      });
      setInvalidFields(mapped.fields);
      setStockError(mapped.stock);
      setTracksSerialsError(mapped.tracksSerials);
      const refusedSlug = (["vi", "en"] as const).find((language) =>
        readSlugError(mapped.fields, language),
      );
      if (mapped.stock) {
        stockRef.current?.focus();
      } else if (mapped.tracksSerials) {
        tracksSerialsRef.current?.focus();
      } else if (refusedSlug) {
        form
          .querySelector<HTMLInputElement>(`[name="${refusedSlug}.slug"]`)
          ?.focus();
      }
    }
    setSaving(false);
  }

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="font-heading text-2xl font-semibold">
        {product ? "Sửa sản phẩm" : "Thêm sản phẩm"}
      </h1>
      <form method="post" onSubmit={handleSubmit} className="space-y-6">
        <fieldset className="space-y-4 rounded-lg border border-border p-4">
          <legend className="px-1 text-sm font-medium">Thông tin chung</legend>
          <TextField
            label="Mã sản phẩm (SKU)"
            name="sku"
            defaultValue={product?.sku}
            required
            maxLength={50}
            pattern={SKU_PATTERN}
            title={SKU_RULE}
            hint={SKU_RULE}
            error={
              duplicateFields.includes("sku") ? "Mã này đã được dùng." : null
            }
            onChange={handleSkuChange}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Danh mục"
              name="categoryId"
              defaultValue={product ? String(product.categoryId) : ""}
              required
            >
              <NativeSelectOption value="">Chọn danh mục</NativeSelectOption>
              {categories.map((category) => (
                <NativeSelectOption
                  key={category.id}
                  value={String(category.id)}
                >
                  {category.label}
                </NativeSelectOption>
              ))}
            </SelectField>
            <SelectField
              label="Thương hiệu"
              name="brandId"
              defaultValue={defaultBrandId}
              required
            >
              <NativeSelectOption value="">Chọn thương hiệu</NativeSelectOption>
              {brands.map((brand) => (
                <NativeSelectOption key={brand.id} value={String(brand.id)}>
                  {brand.label}
                </NativeSelectOption>
              ))}
            </SelectField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              ref={stockRef}
              label="Tồn kho"
              name="stock"
              type="number"
              value={stock}
              readOnly={tracksSerials}
              aria-readonly={tracksSerials || undefined}
              min={0}
              max={1000000}
              step={1}
              required
              hint={
                tracksSerials ? "Đổi tồn kho qua trang Kho hàng" : undefined
              }
              error={stockError}
              className={
                tracksSerials
                  ? "bg-muted text-muted-foreground dark:bg-muted"
                  : undefined
              }
              onChange={(event) => handleStockChange(event.target.value)}
            />
            <TextField
              label="Bảo hành (tháng)"
              name="warrantyMonths"
              type="number"
              defaultValue={product?.warrantyMonths ?? 12}
              min={0}
              max={120}
              step={1}
              required
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <input
                ref={tracksSerialsRef}
                id={tracksSerialsId}
                type="checkbox"
                name="tracksSerials"
                checked={tracksSerials}
                disabled={saving}
                aria-describedby={
                  tracksSerialsError
                    ? `${tracksSerialsHintId} ${tracksSerialsErrorId}`
                    : tracksSerialsHintId
                }
                aria-invalid={tracksSerialsError ? true : undefined}
                onChange={(event) =>
                  handleTracksSerialsChange(event.target.checked)
                }
                className="size-4 rounded border border-input accent-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              />
              <Label htmlFor={tracksSerialsId}>Theo dõi số serial</Label>
            </div>
            <p
              id={tracksSerialsHintId}
              className="text-sm text-muted-foreground"
            >
              Chỉ bật hoặc tắt được khi tồn kho bằng 0. Hàng có serial nhập và
              xuất qua trang Kho hàng.
            </p>
            {tracksSerialsError && (
              <p
                id={tracksSerialsErrorId}
                role="alert"
                className="text-sm text-destructive"
              >
                {tracksSerialsError}
              </p>
            )}
          </div>
          <TextField
            label="Video YouTube"
            name="videoUrl"
            defaultValue={product?.videoUrl ?? ""}
            maxLength={200}
            hint="Dán link YouTube, ví dụ https://www.youtube.com/watch?v=…"
            error={
              isVideoUrlInvalid
                ? "Link YouTube không hợp lệ. Chỉ chấp nhận link từ youtube.com hoặc youtu.be."
                : null
            }
            onChange={handleVideoUrlChange}
          />
        </fieldset>

        <fieldset className="space-y-4 rounded-lg border border-border p-4">
          <legend className="px-1 text-sm font-medium">Giá bán</legend>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <input
                id={quoteOnlyId}
                type="checkbox"
                name="isQuoteOnly"
                checked={isQuoteOnly}
                aria-describedby={
                  isQuoteOnlyInvalid
                    ? `${quoteOnlyHintId} ${quoteOnlyErrorId}`
                    : quoteOnlyHintId
                }
                aria-invalid={isQuoteOnlyInvalid || undefined}
                onChange={(event) =>
                  handleQuoteOnlyChange(event.target.checked)
                }
                className="size-4 rounded border border-input accent-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              />
              <Label htmlFor={quoteOnlyId}>Chỉ báo giá</Label>
            </div>
            <p id={quoteOnlyHintId} className="text-sm text-muted-foreground">
              Dùng khi giá thay đổi theo ngày. Khách gửi yêu cầu báo giá thay vì
              đặt mua.
            </p>
            {isQuoteOnlyInvalid && (
              <p
                id={quoteOnlyErrorId}
                role="alert"
                className="text-sm text-destructive"
              >
                Sản phẩm đang có hoặc sắp có khuyến mãi. Hãy kết thúc khuyến mãi
                trước.
              </p>
            )}
          </div>

          {!isQuoteOnly && (
            <div className="space-y-3">
              <div className="grid gap-4 sm:grid-cols-2">
                <PriceField
                  currency="VND"
                  label="Giá bán tại Việt Nam (VND)"
                  name="priceVnd"
                  defaultValue={priceVnd}
                  isInvalid={invalidFields.includes("priceVnd")}
                  onValueChange={setPriceVnd}
                />
                <PriceField
                  currency="USD"
                  label="Giá bán quốc tế (USD)"
                  name="priceUsd"
                  defaultValue={priceUsd}
                  isInvalid={invalidFields.includes("priceUsd")}
                  onValueChange={setPriceUsd}
                />
              </div>
              <p className="text-sm text-muted-foreground">
                Hai giá nhập riêng, hệ thống không tự quy đổi.
              </p>
              <fieldset className="space-y-3 border-t pt-4">
                <legend className="pr-2 text-sm font-medium">
                  Giá theo số lượng
                </legend>
                <p className="text-sm text-muted-foreground">
                  Tối đa 5 mức cho mỗi loại tiền. Số lượng càng lớn, đơn giá
                  càng thấp.
                </p>
                {tiers.map((tier, index) => {
                  const field = "priceTiers[" + index + "].";
                  function update(change: Partial<Omit<typeof tier, "id">>) {
                    setTiers(
                      tiers.map((row) =>
                        row.id === tier.id ? { ...row, ...change } : row,
                      ),
                    );
                  }
                  return (
                    <div
                      key={tier.id}
                      className="grid items-start gap-3 sm:grid-cols-[1fr_1fr_1.5fr_auto]"
                    >
                      <SelectField
                        label="Tiền tệ"
                        name={field + "currencyCode"}
                        value={tier.currencyCode}
                        onChange={(event) =>
                          update({
                            currencyCode: event.target
                              .value as PriceTier["currencyCode"],
                          })
                        }
                        error={
                          invalidFields.includes(field + "currencyCode")
                            ? "Chọn VND hoặc USD."
                            : null
                        }
                      >
                        <NativeSelectOption value="vnd">VND</NativeSelectOption>
                        <NativeSelectOption value="usd">USD</NativeSelectOption>
                      </SelectField>
                      <TextField
                        label="Mua từ"
                        name={field + "minQuantity"}
                        required
                        type="number"
                        min={2}
                        max={9999}
                        value={tier.minQuantity}
                        onChange={(event) =>
                          update({ minQuantity: event.target.value })
                        }
                        error={
                          invalidFields.includes(field + "minQuantity")
                            ? "Nhập từ 2 đến 9.999, không trùng và tối đa 5 mức mỗi loại tiền."
                            : null
                        }
                      />
                      <TextField
                        label="Đơn giá"
                        name={field + "price"}
                        required
                        type="number"
                        min={tier.currencyCode === "vnd" ? 1 : 0.01}
                        step={tier.currencyCode === "vnd" ? 1 : 0.01}
                        value={tier.price}
                        onChange={(event) =>
                          update({ price: event.target.value })
                        }
                        error={
                          invalidFields.includes(field + "price")
                            ? "Đơn giá phải lớn hơn 0, thấp hơn giá bán và các mức có số lượng nhỏ hơn."
                            : null
                        }
                      />
                      <Button
                        type="button"
                        variant="outline"
                        className="sm:mt-6"
                        aria-label={"Xóa mức giá " + (index + 1)}
                        onClick={() => {
                          setTiers(tiers.filter((row) => row.id !== tier.id));
                          setInvalidFields(
                            invalidFields.filter(
                              (key) => !key.startsWith("priceTiers["),
                            ),
                          );
                        }}
                      >
                        Xóa
                      </Button>
                    </div>
                  );
                })}
                <Button
                  type="button"
                  variant="outline"
                  disabled={tiers.length >= 10}
                  onClick={() =>
                    setTiers([
                      ...tiers,
                      {
                        id: nextTierId.current++,
                        currencyCode:
                          tiers.filter((row) => row.currencyCode === "vnd")
                            .length >= 5
                            ? "usd"
                            : "vnd",
                        minQuantity: "",
                        price: "",
                      },
                    ])
                  }
                >
                  Thêm mức giá
                </Button>
              </fieldset>
              <fieldset className="space-y-3">
                <legend className="font-medium">Giá đại lý</legend>
                <p className="text-sm text-muted-foreground">
                  Để trống nếu không áp dụng giá riêng cho cấp này.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {resellerRows.map((row, index) => {
                    const position = resellerPrices.findIndex(
                      (price) =>
                        price.level === row.level &&
                        price.currencyCode === row.currencyCode,
                    );
                    const name = "resellerPrices[" + position + "].";
                    return (
                      <TextField
                        key={index}
                        label={
                          "Cấp " +
                          row.level +
                          " · " +
                          row.currencyCode.toUpperCase()
                        }
                        name={"reseller-" + row.level + row.currencyCode}
                        type="number"
                        min={row.currencyCode === "vnd" ? 1 : 0.01}
                        step={row.currencyCode === "vnd" ? 1 : 0.01}
                        value={row.price}
                        onChange={(event) => {
                          setResellerRows(
                            resellerRows.map((input) =>
                              input === row
                                ? { ...input, price: event.target.value }
                                : input,
                            ),
                          );
                          setInvalidFields(
                            invalidFields.filter(
                              (key) => !key.startsWith("resellerPrices["),
                            ),
                          );
                        }}
                        error={
                          invalidFields.some((key) => key.startsWith(name))
                            ? "Nhập giá hợp lệ, lớn hơn 0 và thấp hơn giá bán."
                            : null
                        }
                      />
                    );
                  })}
                </div>
              </fieldset>
            </div>
          )}
        </fieldset>

        <fieldset className="space-y-4 rounded-lg border border-border p-4">
          <legend className="px-1 text-sm font-medium">Tiếng Việt</legend>
          <NameSlugFields
            prefix="vi."
            nameLabel="Tên tiếng Việt"
            defaultName={product?.vi.name}
            defaultSlug={product?.vi.slug}
            nameMaxLength={200}
            isSlugTaken={duplicateFields.includes("vi.slug")}
            slugError={readSlugError(invalidFields, "vi")}
          />
          {draftAvailable && (
            <div className="space-y-2 text-sm">
              <Button
                type="button"
                variant="outline"
                disabled={drafting || saving}
                onClick={(event) => {
                  if (event.currentTarget.form)
                    void writeDraft(event.currentTarget.form);
                }}
              >
                {drafting ? "Đang viết nháp…" : "Viết nháp mô tả bằng AI"}
              </Button>
              {draftFailure && (
                <p role="alert" className="text-destructive">
                  {draftFailure}
                </p>
              )}
              {unsupported && (
                <p role="status" className="text-muted-foreground">
                  Bản nháp do AI viết từ dữ liệu sản phẩm. Hãy đọc và sửa trước
                  khi lưu.
                </p>
              )}
              {warning && (
                <p role="alert" className="text-destructive">
                  {warning}
                </p>
              )}
            </div>
          )}
          <TextareaField
            label="Mô tả"
            name="vi.description"
            readOnly={drafting}
            value={descriptions.vi}
            onChange={(event) =>
              setDescriptions({ ...descriptions, vi: event.target.value })
            }
            className="min-h-32"
            maxLength={20000}
          />
          <TextareaField
            label="Thiết bị tương thích"
            name="vi.compatibility"
            defaultValue={product?.vi.compatibility}
            hint="Mỗi dòng một mục"
            className="min-h-24"
            maxLength={5000}
          />
        </fieldset>

        <fieldset className="space-y-4 rounded-lg border border-border p-4">
          <legend className="px-1 text-sm font-medium">Tiếng Anh</legend>
          <NameSlugFields
            prefix="en."
            nameLabel="Tên tiếng Anh"
            defaultName={product?.en.name}
            defaultSlug={product?.en.slug}
            nameMaxLength={200}
            isSlugTaken={duplicateFields.includes("en.slug")}
            slugError={readSlugError(invalidFields, "en")}
          />
          <TextareaField
            label="Mô tả"
            name="en.description"
            readOnly={drafting}
            value={descriptions.en}
            onChange={(event) =>
              setDescriptions({ ...descriptions, en: event.target.value })
            }
            className="min-h-32"
            maxLength={20000}
          />
          <TextareaField
            label="Thiết bị tương thích"
            name="en.compatibility"
            defaultValue={product?.en.compatibility}
            hint="Mỗi dòng một mục"
            className="min-h-24"
            maxLength={5000}
          />
        </fieldset>

        <fieldset className="space-y-4 rounded-lg border border-border p-4">
          <legend className="px-1 text-sm font-medium">
            Thông số kỹ thuật
          </legend>
          <SpecsFields
            rows={specRows}
            onChange={handleSpecsChange}
            invalidKeys={invalidSpecKeys}
          />
        </fieldset>

        <VisibleField
          defaultChecked={product ? product.isActive : true}
          hint="Khi ẩn, khách không thấy và không mua được sản phẩm này."
        />

        {!product && (
          <p className="text-sm text-muted-foreground">
            Sau khi lưu, bạn sẽ thêm được ảnh, driver và phụ kiện.
          </p>
        )}

        <fieldset disabled={drafting}>
          <SaveBar saving={saving} error={error} cancelHref={PRODUCTS_PATH} />
        </fieldset>
      </form>
    </div>
  );
}
