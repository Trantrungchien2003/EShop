"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";

import { NameSlugFields } from "@/components/name-slug-fields";
import { SaveBar } from "@/components/save-bar";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { TextareaField } from "@/components/textarea-field";
import { Label } from "@/components/ui/label";
import { NativeSelectOption } from "@/components/ui/native-select";
import { VisibleField } from "@/components/visible-field";
import { getSaveErrorMessage, saveToApi } from "@/lib/api/save-to-api";

import { PRODUCTS_PATH } from "../product-filters";
import { toSpecRows, toSpecs, type SpecRow } from "../spec-rows";
import type { Option, Product } from "../types";
import { PriceField } from "./price-field";
import { SpecsFields } from "./specs-fields";

type ProductFormProps = {
  /** Missing when adding a product. */
  product?: Product;
  categories: Option[];
  brands: Option[];
};

const SKU_PATTERN = "[A-Za-z0-9]+([._\\-][A-Za-z0-9]+)*";
const SKU_RULE = "Chữ không dấu, số và các dấu . _ -";

export function ProductForm({ product, categories, brands }: ProductFormProps) {
  const router = useRouter();
  const quoteOnlyId = useId();
  const quoteOnlyHintId = `${quoteOnlyId}-hint`;
  const quoteOnlyErrorId = `${quoteOnlyId}-error`;

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicateFields, setDuplicateFields] = useState<string[]>([]);
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const [isQuoteOnly, setIsQuoteOnly] = useState(product?.isQuoteOnly ?? false);
  const [priceVnd, setPriceVnd] = useState(
    product?.priceVnd != null ? String(product.priceVnd) : "",
  );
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setDuplicateFields([]);
    setInvalidFields([]);

    const formData = new FormData(event.currentTarget);
    const quoteOnly = formData.has("isQuoteOnly");
    const body = {
      sku: String(formData.get("sku") ?? ""),
      categoryId: Number(formData.get("categoryId")),
      brandId: Number(formData.get("brandId")),
      stock: Number(formData.get("stock")),
      warrantyMonths: Number(formData.get("warrantyMonths")),
      isQuoteOnly: quoteOnly,
      isActive: formData.has("isActive"),
      priceVnd: quoteOnly ? null : Number(formData.get("priceVnd")),
      priceUsd: quoteOnly ? null : Number(formData.get("priceUsd")),
      videoUrl: String(formData.get("videoUrl") ?? "").trim() || null,
      specs: toSpecs(specRows),
      vi: {
        name: String(formData.get("vi.name") ?? ""),
        slug: String(formData.get("vi.slug") ?? ""),
        description: String(formData.get("vi.description") ?? ""),
        compatibility: String(formData.get("vi.compatibility") ?? ""),
      },
      en: {
        name: String(formData.get("en.name") ?? ""),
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
      setInvalidFields(result.fields);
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
              label="Tồn kho"
              name="stock"
              type="number"
              defaultValue={product?.stock ?? 0}
              min={0}
              max={1000000}
              step={1}
              required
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
          />
          <TextareaField
            label="Mô tả"
            name="vi.description"
            defaultValue={product?.vi.description}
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
          />
          <TextareaField
            label="Mô tả"
            name="en.description"
            defaultValue={product?.en.description}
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

        <SaveBar saving={saving} error={error} cancelHref={PRODUCTS_PATH} />
      </form>
    </div>
  );
}
