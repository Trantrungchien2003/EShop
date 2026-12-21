"use client";

import { ArrowLeft, ArrowRight, Trash2 } from "lucide-react";
import Image from "next/image";
import { useId, useState, type ChangeEvent } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { getSaveErrorMessage, saveToApi } from "@/lib/api/save-to-api";

import { findImageProblem, IMAGE_EXTENSIONS, MAX_IMAGES } from "../file-rules";
import type { ProductImage } from "../types";

type ProductImagesProps = {
  productId: number;
  images: ProductImage[];
};

export function ProductImages({
  productId,
  images: initialImages,
}: ProductImagesProps) {
  const uploadId = useId();
  const [images, setImages] = useState<ProductImage[]>(initialImages);
  const [status, setStatus] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const busy = status !== null;

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (files.length === 0) return;

    const nextErrors: string[] = [];
    const validFiles: File[] = [];
    let remaining = MAX_IMAGES - images.length;

    for (const file of files) {
      const problem = findImageProblem(file);
      if (problem) {
        nextErrors.push(problem);
        continue;
      }
      if (remaining <= 0) {
        nextErrors.push(
          `${file.name}: mỗi sản phẩm có tối đa ${MAX_IMAGES} ảnh.`,
        );
        continue;
      }
      validFiles.push(file);
      remaining -= 1;
    }

    setErrors(nextErrors);
    if (validFiles.length === 0) return;

    setStatus("Đang tải lên…");
    try {
      for (const file of validFiles) {
        const formData = new FormData();
        formData.append("file", file);
        const result = await saveToApi<ProductImage>(
          "POST",
          `/api/admin/products/${productId}/images`,
          formData,
        );
        if (result.status === "saved" && result.data) {
          const added = result.data;
          setImages((current) => [...current, added]);
          continue;
        }
        const message =
          result.status === "invalid"
            ? `${file.name}: nội dung không phải ảnh JPG, PNG hoặc WebP.`
            : `${file.name}: ${getSaveErrorMessage(result) ?? "Chưa lưu được. Vui lòng thử lại sau."}`;
        setErrors((current) => [...current, message]);
        if (
          result.status === "signedOut" ||
          result.status === "forbidden" ||
          result.status === "notFound"
        ) {
          break;
        }
      }
    } finally {
      setStatus(null);
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= images.length) return;

    const previous = images;
    const next = [...images];
    const [moved] = next.splice(index, 1);
    if (!moved) return;
    next.splice(targetIndex, 0, moved);

    setErrors([]);
    setImages(next);
    setStatus("Đang lưu…");
    try {
      const result = await saveToApi(
        "PUT",
        `/api/admin/products/${productId}/images/order`,
        { imageIds: next.map((image) => image.id) },
      );
      if (result.status !== "saved") {
        setImages(previous);
        const message = getSaveErrorMessage(result);
        if (message) setErrors([message]);
      }
    } finally {
      setStatus(null);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Xóa ảnh này? Không thể hoàn tác.")) return;

    setErrors([]);
    setStatus("Đang lưu…");
    try {
      const result = await saveToApi(
        "DELETE",
        `/api/admin/products/${productId}/images/${id}`,
      );
      if (result.status === "saved" || result.status === "notFound") {
        setImages((current) => current.filter((image) => image.id !== id));
        return;
      }
      const message = getSaveErrorMessage(result);
      if (message) setErrors([message]);
    } finally {
      setStatus(null);
    }
  }

  return (
    <section className="space-y-4 rounded-lg border border-border p-4">
      <div className="space-y-1">
        <h2 className="font-heading text-lg font-semibold">Ảnh sản phẩm</h2>
        <p className="text-sm text-muted-foreground">
          JPG, PNG hoặc WebP, tối đa 5 MB mỗi ảnh. Ảnh đầu tiên là ảnh chính.
          Thay đổi ở đây được lưu ngay.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor={uploadId}>Thêm ảnh</Label>
        <input
          id={uploadId}
          type="file"
          multiple
          accept={IMAGE_EXTENSIONS.join(",")}
          disabled={busy}
          onChange={handleUpload}
          className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-lg file:border file:border-border file:bg-background file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-foreground hover:file:bg-muted disabled:opacity-50"
        />
      </div>

      {status && (
        <p role="status" className="text-sm text-muted-foreground">
          {status}
        </p>
      )}

      {errors.length > 0 && (
        <ul
          role="alert"
          className="list-disc space-y-1 pl-5 text-sm text-destructive"
        >
          {errors.map((message, index) => (
            <li key={index}>{message}</li>
          ))}
        </ul>
      )}

      {images.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có ảnh nào.</p>
      ) : (
        <ol className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {images.map((image, index) => {
            const position = index + 1;
            return (
              <li key={image.id} className="space-y-2">
                <div className="relative overflow-hidden rounded-md bg-muted">
                  <Image
                    src={image.url}
                    alt={`Ảnh ${position}`}
                    width={160}
                    height={160}
                    className="aspect-square w-full bg-muted object-contain"
                  />
                  {index === 0 && (
                    <span className="absolute top-1.5 left-1.5 rounded bg-primary px-1.5 py-0.5 text-xs font-medium text-primary-foreground">
                      Ảnh chính
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Đưa ảnh ${position} lên trước`}
                    disabled={busy || index === 0}
                    onClick={() => handleMove(index, -1)}
                  >
                    <ArrowLeft />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Đưa ảnh ${position} ra sau`}
                    disabled={busy || index === images.length - 1}
                    onClick={() => handleMove(index, 1)}
                  >
                    <ArrowRight />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Xóa ảnh ${position}`}
                    disabled={busy}
                    onClick={() => handleDelete(image.id)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
