"use client";

import { CheckCircle2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import { TextareaField } from "@/components/textarea-field";
import { Button } from "@/components/ui/button";
import { saveToApi } from "@/lib/api/save-to-api";
import {
  formatSerialListPreview,
  parseSerialLines,
} from "@/lib/serial-numbers";

import {
  getSerialAssignmentSnapshotKey,
  resolveScopedMessage,
  resolveSerialDraftText,
  type ScopedMessage,
  type SerialDraft,
} from "../serial-assignment-state";
import {
  readAssignSerialsError,
  validateSerialAssignment,
} from "../serial-messages";
import type { AssignSerialsResponse } from "../types";

type SerialAssignmentFormProps = {
  orderId: number;
  itemId: number;
  version: string;
  quantity: number;
  assignedSerials: string[];
  /** Called with the API response after a successful save so sibling items get the new order version. */
  onSaved?: (data: AssignSerialsResponse) => void;
};

export function SerialAssignmentForm({
  orderId,
  itemId,
  version,
  quantity,
  assignedSerials,
  onSaved,
}: SerialAssignmentFormProps) {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [draft, setDraft] = useState<SerialDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [fieldError, setFieldError] = useState<ScopedMessage | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<ScopedMessage | null>(null);

  const snapshotKey = getSerialAssignmentSnapshotKey(version, assignedSerials);
  const serialText = resolveSerialDraftText(draft, version, assignedSerials);
  const activeFieldError = resolveScopedMessage(fieldError, snapshotKey);
  const activeFeedback = resolveScopedMessage(feedback, snapshotKey);

  const parsed = parseSerialLines(serialText);
  const rows = Math.min(6, Math.max(3, quantity));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setFeedback(null);
    setFieldError(null);
    setGeneralError(null);

    const validated = validateSerialAssignment({
      serialText,
      maxQuantity: quantity,
    });
    if (!validated.ok) {
      setFieldError({ snapshotKey, message: validated.error });
      textareaRef.current?.focus();
      return;
    }

    setSaving(true);
    const result = await saveToApi<AssignSerialsResponse>(
      "PUT",
      `/api/admin/stock/orders/${orderId}/items/${itemId}/serials`,
      {
        version,
        serialNumbers: validated.serialNumbers,
      },
    );
    setSaving(false);

    if (result.status === "saved") {
      const savedSerials =
        result.data?.serialNumbers ?? validated.serialNumbers;
      const savedSnapshotKey =
        result.data && onSaved
          ? getSerialAssignmentSnapshotKey(result.data.version, savedSerials)
          : snapshotKey;
      setDraft(
        result.data && onSaved
          ? null
          : { snapshotKey, text: savedSerials.join("\n") },
      );
      setFieldError(null);
      setGeneralError(null);
      setFeedback({
        snapshotKey: savedSnapshotKey,
        message:
          savedSerials.length > 0
            ? `Đã lưu ${savedSerials.length}/${quantity} số serial.`
            : "Đã bỏ toàn bộ số serial đã gán.",
      });
      if (result.data) {
        onSaved?.(result.data);
      }
      router.refresh();
      return;
    }

    const mapped = readAssignSerialsError(result);
    setFieldError(
      mapped.fieldError ? { snapshotKey, message: mapped.fieldError } : null,
    );
    setGeneralError(mapped.generalError);
    if (mapped.fieldError) {
      textareaRef.current?.focus();
    }
    if (mapped.shouldRefresh) {
      router.refresh();
    }
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit}
      className="space-y-3"
    >
      {activeFeedback && (
        <p
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
        >
          <CheckCircle2Icon className="size-4 shrink-0" aria-hidden="true" />
          <span>{activeFeedback}</span>
        </p>
      )}

      <div className="space-y-2">
        <TextareaField
          ref={textareaRef}
          label="Số serial (mỗi dòng một số)"
          name={`serials-${itemId}`}
          rows={rows}
          disabled={saving}
          placeholder="Quét mã vạch hoặc nhập mỗi dòng một số serial…"
          hint={`Đang nhập ${parsed.valid.length}/${quantity} số serial hợp lệ. Có thể lưu dần hoặc để trống rồi lưu để bỏ hết.`}
          error={activeFieldError}
          className="font-mono text-sm"
          value={serialText}
          onChange={(event) => {
            setDraft({ snapshotKey, text: event.target.value });
            if (activeFieldError) setFieldError(null);
            if (generalError) setGeneralError(null);
            if (activeFeedback) setFeedback(null);
          }}
        />

        {!activeFieldError && parsed.invalid.length > 0 && (
          <p className="text-sm text-amber-800 dark:text-amber-300">
            Dòng sai định dạng ({parsed.invalid.length}):{" "}
            {formatSerialListPreview(parsed.invalid)}.
          </p>
        )}

        {!activeFieldError && parsed.duplicates.length > 0 && (
          <p className="text-sm text-amber-800 dark:text-amber-300">
            Serial bị trùng ({parsed.duplicates.length}):{" "}
            {formatSerialListPreview(parsed.duplicates)}.
          </p>
        )}

        {!activeFieldError && parsed.valid.length > quantity && (
          <p className="text-sm text-amber-800 dark:text-amber-300">
            Vượt quá số lượng cần gán ({parsed.valid.length}/{quantity}).
          </p>
        )}
      </div>

      {generalError && (
        <p role="alert" className="text-sm text-destructive">
          {generalError}
        </p>
      )}

      <Button
        type="submit"
        size="sm"
        disabled={saving}
        className="min-h-11 px-4 sm:min-h-8"
      >
        {saving ? "Đang lưu…" : "Lưu serial"}
      </Button>
    </form>
  );
}
