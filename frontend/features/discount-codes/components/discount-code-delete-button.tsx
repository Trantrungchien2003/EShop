"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { saveToApi } from "@/lib/api/save-to-api";

import { readDiscountCodeDeleteError } from "../discount-code-messages";

type DiscountCodeDeleteButtonProps = {
  id: number;
  code: string;
  usedCount: number;
  /** When set (e.g. on the edit page), navigates here after deletion instead of refreshing. */
  redirectTo?: string;
  size?: "default" | "sm";
  disabled?: boolean;
};

export function DiscountCodeDeleteButton({
  id,
  code,
  usedCount,
  redirectTo,
  size = "sm",
  disabled = false,
}: DiscountCodeDeleteButtonProps) {
  const router = useRouter();
  const titleId = useId();
  const descriptionId = useId();

  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    cancelRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !deleting) {
        event.preventDefault();
        setOpen(false);
        setError(null);
        triggerRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, deleting]);

  if (usedCount > 0) {
    return null;
  }

  function handleOpen() {
    setError(null);
    setOpen(true);
  }

  function handleClose() {
    if (deleting) return;
    setOpen(false);
    setError(null);
    triggerRef.current?.focus();
  }

  async function handleConfirmDelete() {
    if (deleting) return;

    setDeleting(true);
    setError(null);

    const result = await saveToApi("DELETE", `/api/admin/discount-codes/${id}`);

    if (result.status === "saved" || result.status === "notFound") {
      setOpen(false);
      if (redirectTo) {
        router.replace(redirectTo);
      } else {
        router.refresh();
      }
      return;
    }

    setError(readDiscountCodeDeleteError(result));
    setDeleting(false);
  }

  return (
    <>
      <Button
        ref={triggerRef}
        type="button"
        variant="destructive"
        size={size}
        disabled={disabled}
        aria-label={`Xóa mã giảm giá ${code}`}
        onClick={handleOpen}
        className="min-h-11 sm:min-h-8"
      >
        Xóa
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              handleClose();
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            className="w-full max-w-md space-y-4 rounded-xl border border-border bg-background p-5 text-left shadow-lg"
          >
            <div className="space-y-2">
              <h2
                id={titleId}
                className="font-heading text-lg font-semibold text-foreground"
              >
                Xóa mã giảm giá{" "}
                <span className="font-mono break-all">{code}</span>?
              </h2>
              <p id={descriptionId} className="text-sm text-muted-foreground">
                Mã giảm giá{" "}
                <span className="font-mono font-medium">{code}</span> sẽ bị xóa
                vĩnh viễn và không thể hoàn tác.
              </p>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
              >
                {error}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <Button
                ref={cancelRef}
                type="button"
                variant="outline"
                disabled={deleting}
                onClick={handleClose}
                className="min-h-11 sm:min-h-9"
              >
                Hủy
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="min-h-11 sm:min-h-9"
              >
                {deleting ? "Đang xóa…" : "Xóa mã"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
