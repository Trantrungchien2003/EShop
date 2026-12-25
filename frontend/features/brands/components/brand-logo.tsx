"use client";

import Image from "next/image";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { getSaveErrorMessage, saveToApi } from "@/lib/api/save-to-api";

import type { Brand } from "../types";

const MAX_LOGO_BYTES = 5 * 1024 * 1024;

/** Uploads, replaces or removes a brand's logo on its own, apart from the brand form. */
export function BrandLogo({ brand }: { brand: Brand }) {
  const input = useRef<HTMLInputElement>(null);
  const [logoUrl, setLogoUrl] = useState(brand.logoUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function change(file?: File) {
    if (busy) return;
    if (file && file.size > MAX_LOGO_BYTES) {
      setError("Ảnh vượt quá 5 MB.");
      return;
    }
    const data = new FormData();
    if (file) data.append("file", file);
    setBusy(true);
    setError(null);
    const result = await saveToApi<Brand>(
      file ? "PUT" : "DELETE",
      `/api/admin/brands/${brand.id}/logo`,
      file ? data : undefined,
    );
    if (result.status === "saved" && result.data) {
      setLogoUrl(result.data.logoUrl);
    } else {
      setError(
        result.status === "invalid" && result.errors.file
          ? "Nội dung tệp phải là ảnh JPG, PNG hoặc WebP, tối đa 5 MB."
          : getSaveErrorMessage(result),
      );
    }
    setBusy(false);
  }

  return (
    <section
      aria-labelledby="brand-logo-title"
      className="max-w-xl space-y-3 rounded-xl border p-5"
    >
      <h2 id="brand-logo-title" className="font-medium">
        Logo
      </h2>
      <p className="text-sm text-muted-foreground">
        Hiện ở dải thương hiệu trên trang chủ và trang sản phẩm. Nên dùng ảnh
        ngang có nền trắng hoặc trong suốt, JPG, PNG hoặc WebP, tối đa 5 MB.
        Logo lưu ngay khi tải lên, không cần bấm Lưu.
      </p>
      {logoUrl ? (
        <div className="flex h-24 items-center justify-center rounded-lg bg-white p-3">
          <Image
            unoptimized
            src={logoUrl}
            width={320}
            height={96}
            alt={`Logo ${brand.name}`}
            className="max-h-full w-auto object-contain"
          />
        </div>
      ) : (
        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          Chưa có logo. Trang khách hiện chữ viết tắt của tên thương hiệu.
        </p>
      )}
      <input
        hidden
        ref={input}
        type="file"
        accept=".jpg,.jpeg,.png,.webp"
        aria-label="Chọn ảnh logo"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void change(file);
        }}
      />
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          {logoUrl ? "Thay logo" : "Tải logo lên"}
        </Button>
        {logoUrl && (
          <Button
            type="button"
            variant="destructive"
            disabled={busy}
            onClick={() => void change()}
          >
            Gỡ logo
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
