"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { saveToApi } from "@/lib/api/save-to-api";
import { cn } from "@/lib/utils";

import { DISCOUNTS_PATH } from "../discount-filters";
import { readDiscountSaveErrors } from "../discount-messages";
import type { DiscountStatus } from "../types";

type DiscountActionsProps = {
  id: number;
  sku: string;
  status: DiscountStatus;
};

export function DiscountActions({ id, sku, status }: DiscountActionsProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status === "ended") {
    return null;
  }

  async function handleEnd() {
    if (
      !window.confirm(
        `Kết thúc ngay đợt giảm giá của ${sku}? Không thể hoàn tác.`,
      )
    ) {
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const result = await saveToApi("POST", `/api/admin/discounts/${id}/end`);
      if (result.status === "saved") {
        router.refresh();
        return;
      }
      setError(
        readDiscountSaveErrors(result).general ??
          "Chưa thực hiện được. Vui lòng thử lại sau.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Xóa đợt giảm giá của ${sku}? Không thể hoàn tác.`)) {
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const result = await saveToApi("DELETE", `/api/admin/discounts/${id}`);
      if (result.status === "saved" || result.status === "notFound") {
        router.refresh();
        return;
      }
      setError(
        readDiscountSaveErrors(result).general ??
          "Chưa thực hiện được. Vui lòng thử lại sau.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center justify-end gap-2">
        <Link
          href={`${DISCOUNTS_PATH}/${id}`}
          aria-label={`Sửa khuyến mãi ${sku}`}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          Sửa
        </Link>
        {status === "running" ? (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={saving}
            onClick={handleEnd}
          >
            {saving ? "Đang xử lý…" : "Kết thúc ngay"}
          </Button>
        ) : (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={saving}
            onClick={handleDelete}
          >
            {saving ? "Đang xóa…" : "Xóa"}
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-right text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
