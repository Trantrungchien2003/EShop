"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getSaveErrorMessage, saveToApi } from "@/lib/api/save-to-api";

export function ArticleDeleteButton({
  id,
  title,
}: {
  id: number;
  title: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function remove() {
    if (!window.confirm(`Xóa vĩnh viễn bài viết “${title}” và các ảnh đi kèm?`))
      return;
    setBusy(true);
    const result = await saveToApi("DELETE", `/api/admin/articles/${id}`);
    if (result.status === "saved" || result.status === "notFound")
      router.refresh();
    else setError(getSaveErrorMessage(result));
    setBusy(false);
  }
  return (
    <div>
      <Button
        variant="destructive"
        size="sm"
        disabled={busy}
        onClick={remove}
        aria-label={`Xóa bài viết ${title}`}
      >
        Xóa
      </Button>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
