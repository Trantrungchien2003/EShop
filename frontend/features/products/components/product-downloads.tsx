"use client";

import { Trash2 } from "lucide-react";
import { useId, useState, type FormEvent } from "react";

import { TextField } from "@/components/text-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { getSaveErrorMessage, saveToApi } from "@/lib/api/save-to-api";
import { formatFileSize } from "@/lib/format-file-size";
import { cn } from "@/lib/utils";

import {
  DOWNLOAD_EXTENSIONS,
  findDownloadProblem,
  MAX_DOWNLOADS,
} from "../file-rules";
import type { ProductDownload } from "../types";

type ProductDownloadsProps = {
  productId: number;
  downloads: ProductDownload[];
};

export function ProductDownloads({
  productId,
  downloads: initialDownloads,
}: ProductDownloadsProps) {
  const fileId = useId();
  const [downloads, setDownloads] =
    useState<ProductDownload[]>(initialDownloads);
  const [status, setStatus] = useState<"uploading" | "saving" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const busy = status !== null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const rawData = new FormData(form);
    const title = String(rawData.get("title") ?? "").trim();
    const file = rawData.get("file");

    if (!title) {
      setError("Vui lòng nhập tên hiển thị.");
      return;
    }
    if (!(file instanceof File) || file.name === "") {
      setError("Vui lòng chọn tệp.");
      return;
    }
    if (downloads.length >= MAX_DOWNLOADS) {
      setError(`Mỗi sản phẩm có tối đa ${MAX_DOWNLOADS} tệp.`);
      return;
    }
    const problem = findDownloadProblem(file);
    if (problem) {
      setError(problem);
      return;
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("file", file);

    setError(null);
    setStatus("uploading");
    try {
      const result = await saveToApi<ProductDownload>(
        "POST",
        `/api/admin/products/${productId}/downloads`,
        formData,
      );
      if (result.status === "saved" && result.data) {
        const added = result.data;
        setDownloads((current) => [...current, added]);
        form.reset();
        return;
      }
      setError(
        result.status === "invalid"
          ? "Tệp không đúng định dạng hoặc tên hiển thị chưa hợp lệ."
          : (getSaveErrorMessage(result) ??
              "Chưa lưu được. Vui lòng thử lại sau."),
      );
    } finally {
      setStatus(null);
    }
  }

  async function handleDelete(download: ProductDownload) {
    if (
      !window.confirm(`Xóa "${download.title}"? Khách sẽ không tải được nữa.`)
    ) {
      return;
    }

    setError(null);
    setStatus("saving");
    try {
      const result = await saveToApi(
        "DELETE",
        `/api/admin/products/${productId}/downloads/${download.id}`,
      );
      if (result.status === "saved" || result.status === "notFound") {
        setDownloads((current) =>
          current.filter((item) => item.id !== download.id),
        );
        return;
      }
      setError(getSaveErrorMessage(result));
    } finally {
      setStatus(null);
    }
  }

  return (
    <section className="space-y-4 rounded-lg border border-border p-4">
      <div className="space-y-1">
        <h2 className="font-heading text-lg font-semibold">
          Driver và tài liệu
        </h2>
        <p className="text-sm text-muted-foreground">
          ZIP, RAR, 7Z, EXE, MSI hoặc PDF, tối đa 200 MB. Khách tải được các tệp
          này ở trang sản phẩm. Thay đổi ở đây được lưu ngay.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField
          label="Tên hiển thị"
          name="title"
          required
          maxLength={200}
          hint="Ví dụ: Driver cho Windows 10 và 11"
          disabled={busy}
        />

        <div className="space-y-2">
          <Label htmlFor={fileId}>Tệp tải lên</Label>
          <input
            id={fileId}
            type="file"
            name="file"
            required
            accept={DOWNLOAD_EXTENSIONS.join(",")}
            disabled={busy}
            className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-lg file:border file:border-border file:bg-background file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-foreground hover:file:bg-muted disabled:opacity-50"
          />
        </div>

        <Button type="submit" disabled={busy}>
          {status === "uploading" ? "Đang tải lên…" : "Tải lên"}
        </Button>
      </form>

      {status && (
        <p role="status" className="text-sm text-muted-foreground">
          {status === "uploading" ? "Đang tải lên…" : "Đang lưu…"}
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {downloads.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có tệp nào.</p>
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border">
          {downloads.map((download) => (
            <li
              key={download.id}
              className="flex flex-wrap items-center justify-between gap-3 p-3"
            >
              <div className="min-w-0">
                <p className="font-medium">{download.title}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {download.fileName} · {formatFileSize(download.sizeBytes)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={download.url}
                  download
                  aria-label={`Tải xuống ${download.title}`}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                  )}
                >
                  Tải xuống
                </a>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label={`Xóa ${download.title}`}
                  disabled={busy}
                  onClick={() => handleDelete(download)}
                >
                  <Trash2 />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
