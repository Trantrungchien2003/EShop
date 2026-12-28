"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { getSaveErrorMessage } from "@/lib/api/save-to-api";

import { publishAllArticles } from "../publish-articles";

/** Publishes every hidden article, whatever the filters show. The result stays after the button has gone. */
export function ArticlePublishAllButton({
  hiddenCount,
}: {
  hiddenCount: number;
}) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function publishAll() {
    if (
      !window.confirm(`Đăng tất cả ${hiddenCount} bài đang ẩn cho khách xem?`)
    )
      return;
    setIsBusy(true);
    setMessage("");
    setError(null);
    const { publishedCount, failedTitles, error } = await publishAllArticles();
    if (error) setError(getSaveErrorMessage(error));
    else {
      if (publishedCount > 0) setMessage(`Đã đăng ${publishedCount} bài viết.`);
      if (failedTitles.length > 0)
        setError(`Chưa đăng được: ${failedTitles.join("; ")}.`);
      router.refresh();
    }
    setIsBusy(false);
  }

  return (
    <>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {message}
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {hiddenCount > 0 && (
        <Button
          variant="outline"
          disabled={isBusy}
          onClick={publishAll}
          className="min-h-11 sm:min-h-9"
        >
          {isBusy ? "Đang đăng…" : `Đăng tất cả (${hiddenCount})`}
        </Button>
      )}
    </>
  );
}
