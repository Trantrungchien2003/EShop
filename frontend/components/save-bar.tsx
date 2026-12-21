"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";

type SaveBarProps = {
  saving: boolean;
  error: string | null;
  cancelHref: string;
};

export function SaveBar({ saving, error, cancelHref }: SaveBarProps) {
  return (
    <div className="space-y-3 pt-2">
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex items-center gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? "Đang lưu…" : "Lưu"}
        </Button>
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href={cancelHref} />}
        >
          Hủy
        </Button>
      </div>
    </div>
  );
}
