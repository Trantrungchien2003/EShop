"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { getSaveErrorMessage } from "@/lib/api/save-to-api";

import { setArticlePublished } from "../publish-articles";

/** "Đăng" for a hidden article, "Ẩn" for a published one. */
export function ArticlePublishButton({
  id,
  title,
  isPublished,
}: {
  id: number;
  title: string;
  isPublished: boolean;
}) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function change() {
    const question = isPublished
      ? `Ẩn bài viết “${title}”? Khách sẽ không xem được nữa.`
      : `Đăng bài viết “${title}” cho khách xem?`;
    if (!window.confirm(question)) return;
    setIsBusy(true);
    const result = await setArticlePublished(id, !isPublished);
    setError(getSaveErrorMessage(result));
    if (result.status === "saved" || result.status === "notFound")
      router.refresh();
    setIsBusy(false);
  }

  const action = isPublished ? "Ẩn" : "Đăng";
  return (
    <div>
      <Button
        size="sm"
        variant={isPublished ? "outline" : "default"}
        disabled={isBusy}
        onClick={change}
        aria-label={`${action} bài viết ${title}`}
        className="min-h-11 min-w-13 sm:min-h-8"
      >
        {action}
      </Button>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
