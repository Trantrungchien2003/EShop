"use client";

import { X } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPrice } from "@/lib/format-price";
import { cn } from "@/lib/utils";

import { searchPickableProducts } from "../api/search-products";
import type {
  CategoryOption,
  PickableProduct,
  PickableProductPage,
} from "../types";

export const MAX_SELECTED_PRODUCTS = 100;

type ProductPickerProps = {
  initialPage: PickableProductPage;
  categories: CategoryOption[];
  selected: PickableProduct[];
  onChange: (next: PickableProduct[]) => void;
  productErrors: Record<number, string>;
  error?: string | null;
  disabled?: boolean;
};

export function ProductPicker({
  initialPage,
  categories,
  selected,
  onChange,
  productErrors,
  error,
  disabled = false,
}: ProductPickerProps) {
  const selectAllId = useId();
  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const [pageData, setPageData] = useState<PickableProductPage>(initialPage);
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [limitNotice, setLimitNotice] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const selectedIds = new Set(selected.map((product) => product.id));
  const eligibleOnPage = pageData.items.filter((item) => !item.isQuoteOnly);
  const allEligibleSelected =
    eligibleOnPage.length > 0 &&
    eligibleOnPage.every((item) => selectedIds.has(item.id));
  const pageCount =
    pageData.pageSize > 0
      ? Math.max(1, Math.ceil(pageData.totalCount / pageData.pageSize))
      : 1;

  const skuById = new Map<number, string>();
  for (const item of selected) {
    skuById.set(item.id, item.sku);
  }
  for (const item of pageData.items) {
    if (!skuById.has(item.id)) {
      skuById.set(item.id, item.sku);
    }
  }
  const productErrorEntries = Object.entries(productErrors).map(
    ([idText, message]) => ({
      id: Number(idText),
      sku: skuById.get(Number(idText)) ?? `#${idText}`,
      message,
    }),
  );

  async function loadPage(
    nextSearch: string,
    nextCategoryId: string,
    nextPage: number,
  ) {
    const requestId = ++requestIdRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setLoadError(null);

    try {
      const result = await searchPickableProducts(
        { search: nextSearch, categoryId: nextCategoryId, page: nextPage },
        controller.signal,
      );
      if (requestId !== requestIdRef.current) {
        return;
      }
      if (result.status === "ok") {
        setPageData(result.data);
      } else if (result.status === "signedOut") {
        setLoadError(
          "Phiên đăng nhập đã hết. Hãy mở tab mới, đăng nhập rồi thử lại.",
        );
      } else {
        setLoadError("Chưa tải được sản phẩm.");
      }
      setLoading(false);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") {
        return;
      }
      if (requestId !== requestIdRef.current) {
        return;
      }
      setLoadError("Chưa tải được sản phẩm.");
      setLoading(false);
    }
  }

  function handleSearch() {
    const trimmed = searchInput.trim();
    setAppliedSearch(trimmed);
    void loadPage(trimmed, categoryId, 1);
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      handleSearch();
    }
  }

  function handleCategoryChange(nextCategoryId: string) {
    const trimmed = searchInput.trim();
    setCategoryId(nextCategoryId);
    setAppliedSearch(trimmed);
    void loadPage(trimmed, nextCategoryId, 1);
  }

  function handleToggleProduct(product: PickableProduct) {
    if (selectedIds.has(product.id)) {
      setLimitNotice(null);
      onChange(selected.filter((item) => item.id !== product.id));
      return;
    }
    if (product.isQuoteOnly) {
      return;
    }
    if (selected.length >= MAX_SELECTED_PRODUCTS) {
      setLimitNotice(`Chỉ chọn được tối đa ${MAX_SELECTED_PRODUCTS} sản phẩm.`);
      return;
    }
    setLimitNotice(null);
    onChange([...selected, product]);
  }

  function handleToggleAllOnPage() {
    if (allEligibleSelected) {
      const pageIds = new Set(eligibleOnPage.map((item) => item.id));
      setLimitNotice(null);
      onChange(selected.filter((item) => !pageIds.has(item.id)));
      return;
    }

    const next = [...selected];
    let hitLimit = false;
    for (const item of eligibleOnPage) {
      if (selectedIds.has(item.id)) {
        continue;
      }
      if (next.length >= MAX_SELECTED_PRODUCTS) {
        hitLimit = true;
        break;
      }
      next.push(item);
    }
    setLimitNotice(
      hitLimit
        ? `Chỉ chọn được tối đa ${MAX_SELECTED_PRODUCTS} sản phẩm.`
        : null,
    );
    onChange(next);
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-sm font-medium">
          Đã chọn {selected.length}/{MAX_SELECTED_PRODUCTS} sản phẩm
        </p>
        {selected.length > 0 && (
          <ul aria-label="Sản phẩm đã chọn" className="flex flex-wrap gap-2">
            {selected.map((item) => {
              const hasProblem = item.id in productErrors;
              return (
                <li
                  key={item.id}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                    hasProblem
                      ? "border-destructive bg-destructive/10 text-destructive"
                      : "border-border bg-secondary text-secondary-foreground",
                  )}
                >
                  <span>{item.sku}</span>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={`Bỏ chọn ${item.sku}`}
                    onClick={() => handleToggleProduct(item)}
                    className="rounded-full p-0.5 hover:bg-black/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50 dark:hover:bg-white/10"
                  >
                    <X className="size-3" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {limitNotice && (
        <p role="alert" className="text-sm text-destructive">
          {limitNotice}
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {productErrorEntries.length > 0 && (
        <ul
          role="alert"
          className="list-disc space-y-1 pl-5 text-sm text-destructive"
        >
          {productErrorEntries.map((item) => (
            <li key={item.id}>
              <span className="font-medium">{item.sku}</span>: {item.message}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="search"
          value={searchInput}
          maxLength={100}
          disabled={disabled}
          placeholder="Tìm theo tên hoặc mã"
          aria-label="Tìm sản phẩm để áp dụng khuyến mãi"
          onChange={(event) => setSearchInput(event.target.value)}
          onKeyDown={handleSearchKeyDown}
          className="min-w-48 flex-1 sm:max-w-xs"
        />
        <NativeSelect
          value={categoryId}
          disabled={disabled}
          aria-label="Lọc theo danh mục"
          onChange={(event) => handleCategoryChange(event.target.value)}
        >
          <NativeSelectOption value="">Tất cả danh mục</NativeSelectOption>
          {categories.map((category) => (
            <NativeSelectOption key={category.id} value={String(category.id)}>
              {category.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button
          type="button"
          variant="outline"
          disabled={disabled || loading}
          onClick={handleSearch}
        >
          Tìm
        </Button>
      </div>

      {loading && (
        <p role="status" className="text-sm text-muted-foreground">
          Đang tải sản phẩm…
        </p>
      )}

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
        >
          <span>{loadError}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() =>
              void loadPage(appliedSearch, categoryId, pageData.page)
            }
          >
            Thử lại
          </Button>
        </div>
      )}

      {pageData.items.length === 0 ? (
        <p className="rounded-lg border border-border p-6 text-center text-sm text-muted-foreground">
          Không tìm thấy sản phẩm phù hợp.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <input
                  id={selectAllId}
                  type="checkbox"
                  checked={allEligibleSelected}
                  disabled={disabled || eligibleOnPage.length === 0}
                  aria-label="Chọn tất cả trong trang"
                  onChange={handleToggleAllOnPage}
                  className="size-4 rounded border border-input accent-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                />
              </TableHead>
              <TableHead>
                <label htmlFor={selectAllId} className="cursor-pointer">
                  Chọn tất cả trong trang
                </label>
              </TableHead>
              <TableHead>Giá</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageData.items.map((product) => {
              const isSelected = selectedIds.has(product.id);
              const rowDisabled =
                disabled ||
                product.isQuoteOnly ||
                (!isSelected && selected.length >= MAX_SELECTED_PRODUCTS);
              return (
                <TableRow
                  key={product.id}
                  data-state={isSelected ? "selected" : undefined}
                >
                  <TableCell>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      disabled={rowDisabled}
                      aria-label={`Chọn ${product.sku}`}
                      onChange={() => handleToggleProduct(product)}
                      className="size-4 rounded border border-input accent-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </TableCell>
                  <TableCell className="min-w-52 whitespace-normal">
                    <div className="flex items-center gap-3">
                      {product.imageUrl ? (
                        <Image
                          src={product.imageUrl}
                          alt=""
                          width={40}
                          height={40}
                          className="size-10 shrink-0 rounded-md bg-muted object-contain"
                        />
                      ) : (
                        <div
                          className="size-10 shrink-0 rounded-md bg-muted"
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium">{product.name}</span>
                          {product.isQuoteOnly && (
                            <Badge variant="outline">Chỉ báo giá</Badge>
                          )}
                          {!product.isActive && (
                            <Badge variant="secondary">Đã ẩn</Badge>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {product.sku}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {product.isQuoteOnly ||
                    product.priceVnd === null ||
                    product.priceUsd === null ? (
                      <span className="text-muted-foreground">Chỉ báo giá</span>
                    ) : (
                      <>
                        <div>{formatPrice(product.priceVnd, "VND")}</div>
                        <div className="text-xs text-muted-foreground">
                          {formatPrice(product.priceUsd, "USD")}
                        </div>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      {pageCount > 1 && (
        <div className="flex items-center justify-between gap-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || loading || pageData.page <= 1}
            onClick={() =>
              void loadPage(appliedSearch, categoryId, pageData.page - 1)
            }
          >
            Trang trước
          </Button>
          <span className="text-sm text-muted-foreground">
            Trang {pageData.page} / {pageCount}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || loading || pageData.page >= pageCount}
            onClick={() =>
              void loadPage(appliedSearch, categoryId, pageData.page + 1)
            }
          >
            Trang sau
          </Button>
        </div>
      )}
    </div>
  );
}
