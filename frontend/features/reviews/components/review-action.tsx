"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { saveToApi, getSaveErrorMessage } from "@/lib/api/save-to-api";
import type { AdminReview } from "../types";

export function ReviewAction({ review }: { review: AdminReview }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save() {
    setBusy(true);
    const result = await saveToApi(
      "PUT",
      "/api/admin/reviews/" + review.id + "/visibility",
      {
        isHidden: !review.isHidden,
        note: review.isHidden ? null : note.trim(),
        version: review.version,
      },
    );
    setBusy(false);
    if (result.status === "saved") {
      dialog.current?.close();
      router.refresh();
    } else setError(getSaveErrorMessage(result));
  }
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        disabled={busy}
        onClick={() => {
          setError(null);
          if (review.isHidden) void save();
          else {
            setOpen(true);
            dialog.current?.showModal();
          }
        }}
      >
        {review.isHidden ? "Hiện lại" : "Ẩn"}
      </Button>
      {!open && error && (
        <p role="alert" className="max-w-48 whitespace-normal text-destructive">
          {error}
        </p>
      )}
      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        aria-label="Ẩn đánh giá"
        className="m-auto w-full max-w-sm space-y-4 rounded-xl bg-background p-6 text-foreground shadow-lg backdrop:bg-black/50"
      >
        <h2 className="text-lg font-semibold">Ẩn đánh giá</h2>
        <label>
          Lý do ẩn
          <Textarea
            required
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => dialog.current?.close()}>
            Hủy
          </Button>
          <Button disabled={busy || !note.trim()} onClick={save}>
            Ẩn
          </Button>
        </div>
      </dialog>
    </>
  );
}
