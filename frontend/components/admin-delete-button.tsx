"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { adminDeleteMessage } from "@/lib/admin-delete-message";
import { saveToApi, getSaveErrorMessage } from "@/lib/api/save-to-api";

type Props = {
  resource:
    | "categories"
    | "brands"
    | "products"
    | "staff"
    | "customer-accounts"
    | "leads";
  id: number;
  confirmation: string;
  label?: string;
};
export function AdminDeleteButton({
  resource,
  id,
  confirmation,
  label = "Xóa",
}: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function remove() {
    if (!window.confirm(confirmation)) return;
    setBusy(true);
    const result = await saveToApi("DELETE", `/api/admin/${resource}/${id}`);
    if (result.status === "saved" || result.status === "notFound") {
      if (resource === "staff") router.refresh();
      else router.replace(`/admin/${resource}`);
    } else
      setError(
        result.status === "conflict"
          ? adminDeleteMessage(result.reason, resource === "staff")
          : getSaveErrorMessage(result),
      );
    setBusy(false);
  }
  return (
    <div className="space-y-2">
      <Button
        size="sm"
        type="button"
        variant="destructive"
        disabled={busy}
        onClick={remove}
      >
        {label}
      </Button>
      {error && (
        <p
          role="alert"
          className="max-w-xs text-sm whitespace-normal text-destructive"
        >
          {error}
        </p>
      )}
    </div>
  );
}
