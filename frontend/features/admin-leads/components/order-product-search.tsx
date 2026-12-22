"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatPrice, type Currency } from "@/lib/format-price";
import { cn } from "@/lib/utils";

import { searchOrderProducts } from "../lead-api";
import { getFixedProductUnitPrice } from "../lead-order-payload";
import type { OrderProduct } from "../types";

const SEARCH_DEBOUNCE_MS = 300;

type OrderProductSearchProps = {
  selectedProduct: OrderProduct | null;
  currency: Currency;
  disabled?: boolean;
  error?: string | null;
  onSelect: (product: OrderProduct | null) => void;
};

export function OrderProductSearch({
  selectedProduct,
  currency,
  disabled = false,
  error,
  onSelect,
}: OrderProductSearchProps) {
  const inputId = useId();
  const listboxId = `${inputId}-listbox`;
  const errorId = `${inputId}-error`;

  const containerRef = useRef<HTMLDivElement>(null);
  const requestSeqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<number | null>(null);

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [results, setResults] = useState<OrderProduct[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
      }
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  async function runSearch(term: string) {
    const seq = ++requestSeqRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setSearchError(null);

    try {
      const result = await searchOrderProducts(term, controller.signal);
      if (seq !== requestSeqRef.current) return;

      if (result.status === "ok") {
        setResults(result.items);
        setActiveIndex(result.items.length > 0 ? 0 : -1);
      } else if (result.status === "signedOut") {
        setResults([]);
        setSearchError(
          "Phiên đăng nhập đã hết. Hãy mở tab mới, đăng nhập rồi thử lại.",
        );
      } else {
        setResults([]);
        setSearchError("Chưa tìm được sản phẩm. Vui lòng thử lại.");
      }
      setLoading(false);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") {
        return;
      }
      if (seq !== requestSeqRef.current) return;
      setResults([]);
      setSearchError("Chưa tìm được sản phẩm. Vui lòng thử lại.");
      setLoading(false);
    }
  }

  function scheduleSearch(nextTerm: string) {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
    }
    debounceRef.current = window.setTimeout(() => {
      debounceRef.current = null;
      void runSearch(nextTerm);
    }, SEARCH_DEBOUNCE_MS);
  }

  function handleQueryChange(nextValue: string) {
    setQuery(nextValue);
    setOpen(true);
    scheduleSearch(nextValue);
  }

  function handleFocus() {
    if (disabled) return;
    setOpen(true);
    if (results.length === 0 && !loading) {
      scheduleSearch(query);
    }
  }

  function handlePick(product: OrderProduct) {
    onSelect(product);
    setQuery("");
    setOpen(false);
    setActiveIndex(-1);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        if (results.length === 0 && !loading) {
          scheduleSearch(query);
        }
        return;
      }
      if (results.length > 0) {
        setActiveIndex((current) =>
          current < results.length - 1 ? current + 1 : 0,
        );
      }
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (open && results.length > 0) {
        setActiveIndex((current) =>
          current > 0 ? current - 1 : results.length - 1,
        );
      }
      return;
    }

    if (event.key === "Enter" && open) {
      event.preventDefault();
      const chosen =
        activeIndex >= 0 && activeIndex < results.length
          ? results[activeIndex]
          : null;
      if (chosen) {
        handlePick(chosen);
      }
      return;
    }

    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
    }
  }

  if (selectedProduct) {
    const fixedPrice = getFixedProductUnitPrice(selectedProduct, currency);
    const listPrice =
      currency === "VND" ? selectedProduct.priceVnd : selectedProduct.priceUsd;
    const hasSale =
      !selectedProduct.isQuoteOnly &&
      fixedPrice !== null &&
      listPrice !== null &&
      fixedPrice < listPrice;

    return (
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-border bg-muted/20 p-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-medium break-words">
                {selectedProduct.name}
              </span>
              {selectedProduct.isQuoteOnly && (
                <Badge variant="outline">Chỉ báo giá</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              SKU: {selectedProduct.sku} · Tồn kho: {selectedProduct.stock}
            </p>
            {!selectedProduct.isQuoteOnly && fixedPrice !== null && (
              <p className="text-xs text-muted-foreground tabular-nums">
                Giá hiện tại:{" "}
                {hasSale && listPrice !== null && (
                  <span className="mr-1.5 line-through">
                    {formatPrice(listPrice, currency)}
                  </span>
                )}
                <span className="font-medium text-foreground">
                  {formatPrice(fixedPrice, currency)}
                </span>
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() => onSelect(null)}
            aria-label={`Đổi sản phẩm ${selectedProduct.sku}`}
            className="min-h-10 shrink-0 gap-1 px-2.5 sm:min-h-8"
          >
            <XIcon className="size-4" aria-hidden="true" />
            Đổi
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    );
  }

  const activeOptionId =
    open && activeIndex >= 0 && activeIndex < results.length
      ? `${listboxId}-option-${results[activeIndex]?.id}`
      : undefined;

  return (
    <div ref={containerRef} className="relative space-y-1.5">
      <Label htmlFor={inputId}>Sản phẩm</Label>
      <div className="relative">
        <SearchIcon
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          id={inputId}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={activeOptionId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          disabled={disabled}
          value={query}
          placeholder="Gõ tên hoặc mã SKU để tìm sản phẩm…"
          onFocus={handleFocus}
          onChange={(event) => handleQueryChange(event.target.value)}
          onKeyDown={handleKeyDown}
          className="min-h-10 pl-8 sm:min-h-8"
        />
      </div>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Kết quả tìm sản phẩm"
          className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {loading && (
            <p className="px-2.5 py-2 text-sm text-muted-foreground">
              Đang tìm sản phẩm…
            </p>
          )}

          {!loading && searchError && (
            <p role="alert" className="px-2.5 py-2 text-sm text-destructive">
              {searchError}
            </p>
          )}

          {!loading && !searchError && results.length === 0 && (
            <p className="px-2.5 py-2 text-sm text-muted-foreground">
              Không tìm thấy sản phẩm đang bán phù hợp.
            </p>
          )}

          {!loading &&
            !searchError &&
            results.map((product, index) => {
              const isActive = index === activeIndex;
              const fixedPrice = getFixedProductUnitPrice(product, currency);
              return (
                <button
                  key={product.id}
                  id={`${listboxId}-option-${product.id}`}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => handlePick(product)}
                  className={cn(
                    "flex min-h-10 w-full flex-col items-start gap-0.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    isActive
                      ? "bg-accent text-accent-foreground"
                      : "hover:bg-accent/60",
                  )}
                >
                  <div className="flex w-full flex-wrap items-center justify-between gap-2">
                    <span className="font-medium break-words">
                      {product.name}
                    </span>
                    {product.isQuoteOnly ? (
                      <Badge variant="outline">Chỉ báo giá</Badge>
                    ) : fixedPrice !== null ? (
                      <span className="text-xs font-medium tabular-nums">
                        {formatPrice(fixedPrice, currency)}
                      </span>
                    ) : null}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {product.sku} · Tồn kho: {product.stock}
                  </span>
                </button>
              );
            })}
        </div>
      )}

      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
