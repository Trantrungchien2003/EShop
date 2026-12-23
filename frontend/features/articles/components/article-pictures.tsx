"use client";
import Image from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { saveToApi, getSaveErrorMessage } from "@/lib/api/save-to-api";
import type { ArticleDetail, ArticlePicture } from "../types";

export function ArticlePictures({
  article,
  busy,
  setBusy,
}: {
  article: ArticleDetail;
  busy: boolean;
  setBusy: (busy: boolean) => void;
}) {
  const [images, setImages] = useState(article.images);
  const [cover, setCover] = useState(article.coverImageUrl);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  async function change(kind: "cover" | "images", file?: File, id?: number) {
    if (busy) return;
    if (
      !file &&
      !window.confirm(
        kind === "cover" ? "Gỡ ảnh bìa?" : "Xóa vĩnh viễn ảnh này?",
      )
    )
      return;
    if (file && file.size > 5 * 1024 * 1024) {
      setError("Ảnh vượt quá 5 MB.");
      return;
    }
    setBusy(true);
    setError(null);
    setNotice("");
    const data = new FormData();
    if (file) data.append("file", file);
    const path =
      "/api/admin/articles/" + article.id + "/" + kind + (id ? "/" + id : "");
    const result = await saveToApi<ArticleDetail | ArticlePicture>(
      file ? (kind === "cover" ? "PUT" : "POST") : "DELETE",
      path,
      file ? data : undefined,
    );
    if (result.status === "saved") {
      const value = result.data;
      if (value && "coverImageUrl" in value) setCover(value.coverImageUrl);
      else if (value) setImages([...images, value]);
      else if (id) setImages(images.filter((i) => i.id !== id));
    } else if (result.status === "conflict" && result.reason === "imageInUse")
      setError(
        "Ảnh đang được dùng trong bài. Hãy gỡ mã ảnh ở cả hai ngôn ngữ và lưu trước khi xóa.",
      );
    else if (result.status === "conflict" && result.reason === "tooManyImages")
      setError("Mỗi bài viết có tối đa 30 ảnh trong bài.");
    else
      setError(
        result.status === "invalid"
          ? "Chọn ảnh JPG, PNG hoặc WebP, tối đa 5 MB."
          : getSaveErrorMessage(result),
      );
    setBusy(false);
  }
  function upload(kind: "cover" | "images") {
    return (
      <label className="inline-flex cursor-pointer items-center rounded-lg border px-3 py-2 text-sm font-medium focus-within:ring-2 hover:bg-muted has-disabled:opacity-50">
        {kind === "images"
          ? "Tải ảnh trong bài"
          : cover
            ? "Thay ảnh bìa"
            : "Tải ảnh bìa"}
        <input
          type="file"
          disabled={busy}
          accept=".jpg,.jpeg,.png,.webp"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void change(kind, file);
          }}
        />
      </label>
    );
  }
  async function copy(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setNotice("Đã sao chép mã ảnh.");
    } catch {
      setNotice("Hãy chọn và sao chép mã bên cạnh ảnh.");
    }
  }
  return (
    <section className="space-y-5">
      <div className="space-y-3 rounded-xl border p-5">
        <h2 className="font-semibold">Ảnh bìa</h2>
        <p className="text-sm text-muted-foreground">
          Nên dùng ảnh ngang 1200 x 630, JPG, PNG hoặc WebP, tối đa 5 MB
        </p>
        {cover && (
          <Image
            unoptimized
            src={cover}
            width={300}
            height={158}
            alt="Ảnh bìa"
            className="rounded-lg"
          />
        )}
        {upload("cover")}
        {cover && (
          <Button
            disabled={busy}
            variant="outline"
            onClick={() => change("cover")}
          >
            Gỡ ảnh
          </Button>
        )}
      </div>
      <div className="space-y-4 rounded-xl border p-5">
        <h2 className="font-semibold">Ảnh trong bài ({images.length}/30)</h2>
        {upload("images")}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <p role="status" className="text-sm">
          {notice}
        </p>
        {images.map(({ id, url }) => {
          const code = "![mô tả ảnh](" + url + ")";
          return (
            <div
              key={id}
              className="flex flex-wrap items-center gap-3 border-t pt-4"
            >
              <Image
                unoptimized
                src={url}
                alt=""
                width={96}
                height={72}
                className="h-18 w-24 rounded-lg object-cover"
              />
              <code className="min-w-40 flex-1 text-xs wrap-anywhere select-all">
                {code}
              </code>
              <Button variant="outline" onClick={() => copy(code)}>
                Sao chép mã
              </Button>
              <Button
                variant="destructive"
                disabled={busy}
                onClick={() => change("images", undefined, id)}
              >
                Xóa ảnh
              </Button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
