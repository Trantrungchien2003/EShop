"use client";

import { startTransition, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { saveFlag } from "@/lib/api/save-flag";
import { getSaveErrorMessage } from "@/lib/api/save-to-api";

/** "Ẩn" for a visible category, "Hiện" for a hidden one. */
export function CategoryVisibilityButton({
  id,
  name,
  isActive,
}: {
  id: number;
  name: string;
  isActive: boolean;
}) {
  const router = useRouter();
  const [isSaving, startSaving] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function change() {
    if (isSaving) return;
    startSaving(async () => {
      const result = await saveFlag(
        `/api/admin/categories/${id}`,
        "isActive",
        !isActive,
      );
      startTransition(() => {
        setError(getSaveErrorMessage(result));
        router.refresh();
      });
    });
  }

  const action = isActive ? "Ẩn" : "Hiện";
  return (
    <div>
      <Button
        variant={isActive ? "outline" : "default"}
        size="sm"
        aria-disabled={isSaving}
        onClick={change}
        aria-label={`${action} danh mục ${name}`}
        className="min-h-11 min-w-13 sm:min-h-8"
      >
        {action}
      </Button>
      {error && (
        <p role="alert" className="max-w-52 whitespace-normal text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
