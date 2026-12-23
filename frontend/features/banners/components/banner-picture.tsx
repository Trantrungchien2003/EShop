"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { getSaveErrorMessage, saveToApi } from "@/lib/api/save-to-api";
import type { BannerDetail } from "../types";

type BannerPictureProps = {
  kind: "desktop" | "mobile";
  banner: BannerDetail;
  busy: boolean;
  setBusy: (value: boolean) => void;
  onChange: (value: BannerDetail) => void;
};

export function BannerPicture({
  kind,
  banner,
  busy,
  setBusy,
  onChange,
}: BannerPictureProps) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const mobile = kind === "mobile";
  const url = mobile ? banner.mobileImageUrl : banner.imageUrl;
  const label = mobile ? "Ảnh điện thoại" : "Ảnh máy tính";
  async function change(file?: File) {
    if (busy || (!file && !mobile)) return;
    if (file && file.size > 5 * 1024 * 1024) {
      setError("Ảnh vượt quá 5 MB.");
      return;
    }
    const data = new FormData();
    if (file) data.append("file", file);
    setBusy(true);
    setError(null);
    const result = await saveToApi<BannerDetail>(
      file ? "PUT" : "DELETE",
      `/api/admin/banners/${banner.id}/image?kind=${kind}`,
      file ? data : undefined,
    );
    if (result.status === "saved" && result.data) onChange(result.data);
    else
      setError(
        result.status === "invalid" && result.errors.file
          ? "Nội dung tệp phải là ảnh JPG, PNG hoặc WebP, tối đa 5 MB."
          : getSaveErrorMessage(result),
      );
    setBusy(false);
  }
  return (
    <div className="flex flex-col gap-3 rounded-xl border p-5">
      <h3 className="font-medium">{label}</h3>
      <p className="text-sm text-muted-foreground">
        {mobile
          ? "Nên dùng ảnh dọc 800 x 1000, để chữ ở giữa ảnh; không bắt buộc, nếu trống điện thoại dùng ảnh máy tính"
          : "Nên dùng ảnh 1600 x 600, JPG, PNG hoặc WebP, tối đa 5 MB"}
      </p>
      {url && (
        <Image
          unoptimized
          src={url}
          width={mobile ? 800 : 1600}
          height={600}
          alt={label}
          className="h-40 w-full rounded-lg object-contain"
        />
      )}
      <input
        hidden
        ref={input}
        type="file"
        accept=".jpg,.jpeg,.png,.webp"
        aria-label={label}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void change(file);
        }}
      />
      <div className="mt-auto flex gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          {url ? "Thay ảnh" : "Tải ảnh lên"}
        </Button>
        {mobile && url && (
          <Button
            type="button"
            variant="destructive"
            disabled={busy}
            onClick={() => change()}
          >
            Gỡ ảnh
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
