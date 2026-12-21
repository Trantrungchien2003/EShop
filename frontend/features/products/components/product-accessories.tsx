"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getSaveErrorMessage, saveToApi } from "@/lib/api/save-to-api";
import {
  searchAdminProducts,
  type AdminProductSummary,
} from "@/lib/api/search-admin-products";

import type { Product, ProductAccessory } from "../types";

const MAX_ACCESSORIES = 20;
const SEARCH_PAGE_SIZE = 20;

type ProductAccessoriesProps = {
  productId: number;
  accessories: ProductAccessory[];
};

export function ProductAccessories({
  productId,
  accessories: initialAccessories,
}: ProductAccessoriesProps) {
  const searchInputId = useId();
  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const [accessories, setAccessories] =
    useState<ProductAccessory[]>(initialAccessories);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [searchResults, setSearchResults] = useState<
    AdminProductSummary[] | null
  >(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const busy = status !== null;
  const chosenIds = new Set(accessories.map((item) => item.id));
  const candidateResults =
    searchResults?.filter(
      (item) => item.id !== productId && !chosenIds.has(item.id),
    ) ?? null;

  async function reloadFromServer(fallback: ProductAccessory[]) {
    try {
      const response = await fetch(`/api/admin/products/${productId}`);
      if (response.ok) {
        const latest = (await response.json()) as Product;
        setAccessories(latest.accessories);
        return;
      }
    } catch {
      // Fall back to the last known list when the server cannot be reached.
    }
    setAccessories(fallback);
  }

  async function saveAccessories(next: ProductAccessory[]) {
    const previous = accessories;
    setError(null);
    setAccessories(next);
    setStatus("Đang lưu…");
    try {
      const result = await saveToApi<ProductAccessory[]>(
        "PUT",
        `/api/admin/products/${productId}/accessories`,
        { accessoryIds: next.map((item) => item.id) },
      );
      if (result.status === "saved" && result.data) {
        setAccessories(result.data);
        return;
      }
      await reloadFromServer(previous);
      setError(
        result.status === "invalid"
          ? "Danh sách phụ kiện không hợp lệ (tối đa 20 mục, không trùng và không chọn chính sản phẩm này)."
          : (getSaveErrorMessage(result) ??
              "Chưa lưu được. Vui lòng thử lại sau."),
      );
    } finally {
      setStatus(null);
    }
  }

  async function handleSearch() {
    const requestId = ++requestIdRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setSearching(true);
    setSearchError(null);
    try {
      const result = await searchAdminProducts(
        { search: searchInput.trim(), pageSize: SEARCH_PAGE_SIZE },
        controller.signal,
      );
      if (requestId !== requestIdRef.current) return;
      if (result.status === "ok") {
        setSearchResults(result.data.items);
      } else if (result.status === "signedOut") {
        setSearchError(
          "Phiên đăng nhập đã hết. Hãy mở tab mới, đăng nhập rồi thử lại.",
        );
      } else {
        setSearchError("Chưa tìm được sản phẩm. Vui lòng thử lại.");
      }
      setSearching(false);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") {
        return;
      }
      if (requestId !== requestIdRef.current) return;
      setSearchError("Chưa tìm được sản phẩm. Vui lòng thử lại.");
      setSearching(false);
    }
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      void handleSearch();
    }
  }

  function handleAdd(item: AdminProductSummary) {
    if (busy || item.id === productId || chosenIds.has(item.id)) return;
    if (accessories.length >= MAX_ACCESSORIES) {
      setError(`Mỗi sản phẩm có tối đa ${MAX_ACCESSORIES} phụ kiện.`);
      return;
    }
    const added: ProductAccessory = {
      id: item.id,
      sku: item.sku,
      name: item.name,
      imageUrl: item.imageUrl,
      isActive: item.isActive,
    };
    void saveAccessories([...accessories, added]);
  }

  function handleMove(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (busy || targetIndex < 0 || targetIndex >= accessories.length) return;

    const next = [...accessories];
    const [moved] = next.splice(index, 1);
    if (!moved) return;
    next.splice(targetIndex, 0, moved);
    void saveAccessories(next);
  }

  function handleRemove(id: number) {
    if (busy) return;
    void saveAccessories(accessories.filter((item) => item.id !== id));
  }

  return (
    <section className="space-y-4 rounded-lg border border-border p-4">
      <div className="space-y-1">
        <h2 className="font-heading text-lg font-semibold">Phụ kiện đi kèm</h2>
        <p className="text-sm text-muted-foreground">
          Tối đa {MAX_ACCESSORIES} phụ kiện. Chọn theo một chiều và lưu ngay.
          Phụ kiện đang ẩn sẽ không hiển thị cho khách.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor={searchInputId}>Tìm sản phẩm để thêm</Label>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            id={searchInputId}
            type="search"
            value={searchInput}
            maxLength={100}
            disabled={busy}
            placeholder="Tìm theo tên hoặc mã SKU"
            onChange={(event) => setSearchInput(event.target.value)}
            onKeyDown={handleSearchKeyDown}
            className="min-w-44 flex-1"
          />
          <Button
            type="button"
            variant="outline"
            disabled={busy || searching}
            onClick={() => void handleSearch()}
            className="min-h-10 sm:min-h-8"
          >
            {searching ? "Đang tìm…" : "Tìm"}
          </Button>
        </div>
      </div>

      {searchError && (
        <p role="alert" className="text-sm text-destructive">
          {searchError}
        </p>
      )}

      {candidateResults !== null && (
        <div className="space-y-2 rounded-md border border-border bg-muted/25 p-3">
          {candidateResults.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Không tìm thấy sản phẩm phù hợp để thêm.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {candidateResults.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    {item.imageUrl ? (
                      <Image
                        src={item.imageUrl}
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
                        <span className="font-medium break-words">
                          {item.name}
                        </span>
                        {!item.isActive && (
                          <Badge variant="secondary">Đang ẩn</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {item.sku}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy || accessories.length >= MAX_ACCESSORIES}
                    aria-label={`Thêm ${item.name}`}
                    onClick={() => handleAdd(item)}
                    className="min-h-10 sm:min-h-8"
                  >
                    <Plus />
                    Thêm
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {status && (
        <p role="status" className="text-sm text-muted-foreground">
          {status}
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {accessories.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có phụ kiện nào.</p>
      ) : (
        <ol className="divide-y divide-border rounded-md border border-border">
          {accessories.map((accessory, index) => (
            <li
              key={accessory.id}
              className="flex flex-wrap items-center justify-between gap-3 p-3"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                {accessory.imageUrl ? (
                  <Image
                    src={accessory.imageUrl}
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
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-medium break-words">
                      {accessory.name}
                    </span>
                    {!accessory.isActive && (
                      <Badge variant="secondary">Đang ẩn</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {accessory.sku}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Đưa ${accessory.name} lên trên`}
                  disabled={busy || index === 0}
                  onClick={() => handleMove(index, -1)}
                  className="size-10 sm:size-8"
                >
                  <ArrowUp />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Đưa ${accessory.name} xuống dưới`}
                  disabled={busy || index === accessories.length - 1}
                  onClick={() => handleMove(index, 1)}
                  className="size-10 sm:size-8"
                >
                  <ArrowDown />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Bỏ ${accessory.name}`}
                  disabled={busy}
                  onClick={() => handleRemove(accessory.id)}
                  className="size-10 sm:size-8"
                >
                  <Trash2 />
                </Button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
