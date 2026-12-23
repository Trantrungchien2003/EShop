"use client";

import { CheckCircle2Icon, RefreshCwIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import { TextareaField } from "@/components/textarea-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { saveToApi } from "@/lib/api/save-to-api";

import {
  REPAIR_STATUS_ACTION_LABELS,
  REPAIR_STATUS_LABELS,
  requiresRepairStatusNote,
} from "../repair-labels";
import {
  MAX_REPAIR_NOTE_LENGTH,
  readRepairActionErrors,
  validateRepairStaffNote,
  validateRepairStatusNote,
  type RepairActionErrorState,
} from "../repair-validation";
import type { AdminRepairDetail, RepairStatus } from "../types";

type RepairActionsProps = {
  repair: AdminRepairDetail;
};

const EMPTY_ERROR_STATE: RepairActionErrorState = {
  general: null,
  outdated: false,
  fields: {},
};

export function RepairActions({ repair }: RepairActionsProps) {
  const router = useRouter();

  const [prevVersion, setPrevVersion] = useState(repair.version);
  const [selectedStatus, setSelectedStatus] = useState<RepairStatus | null>(
    null,
  );
  const [statusNote, setStatusNote] = useState("");
  const [staffNote, setStaffNote] = useState(repair.staffNote ?? "");

  const [busyAction, setBusyAction] = useState<null | "status" | "note">(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [noteFeedback, setNoteFeedback] = useState<string | null>(null);
  const [statusErrorState, setStatusErrorState] =
    useState<RepairActionErrorState>(EMPTY_ERROR_STATE);
  const [noteErrorState, setNoteErrorState] =
    useState<RepairActionErrorState>(EMPTY_ERROR_STATE);

  const statusNoteRef = useRef<HTMLTextAreaElement>(null);
  const staffNoteRef = useRef<HTMLTextAreaElement>(null);

  if (repair.version !== prevVersion) {
    setPrevVersion(repair.version);
    setStaffNote(repair.staffNote ?? "");
    if (
      selectedStatus !== null &&
      !repair.allowedStatuses.includes(selectedStatus)
    ) {
      setSelectedStatus(null);
      setStatusNote("");
    }
  }

  const busy = busyAction !== null;

  function openStatusPanel(target: RepairStatus) {
    setSelectedStatus(target);
    setStatusNote("");
    setStatusFeedback(null);
    setStatusErrorState(EMPTY_ERROR_STATE);
  }

  function closeStatusPanel() {
    if (busy) return;
    setSelectedStatus(null);
    setStatusNote("");
    setStatusErrorState(EMPTY_ERROR_STATE);
  }

  async function handleStatusSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !selectedStatus) return;

    const validated = validateRepairStatusNote(selectedStatus, statusNote);
    if (!validated.ok) {
      setStatusErrorState({
        general: null,
        outdated: false,
        fields: { note: validated.error },
      });
      statusNoteRef.current?.focus();
      return;
    }

    setBusyAction("status");
    setStatusFeedback(null);
    setStatusErrorState(EMPTY_ERROR_STATE);

    const result = await saveToApi(
      "POST",
      `/api/admin/repairs/${repair.id}/status`,
      {
        status: selectedStatus,
        note: validated.value,
        version: repair.version,
      },
    );

    setBusyAction(null);

    if (result.status === "saved") {
      const doneLabel = REPAIR_STATUS_LABELS[selectedStatus];
      setSelectedStatus(null);
      setStatusNote("");
      setStatusErrorState(EMPTY_ERROR_STATE);
      setStatusFeedback(`Đã chuyển trạng thái sang ${doneLabel}.`);
      router.refresh();
      return;
    }

    const mapped = readRepairActionErrors(result, {
      targetStatus: selectedStatus,
    });
    setStatusErrorState(mapped);
    if (mapped.outdated) {
      router.refresh();
    } else if (mapped.fields.note) {
      statusNoteRef.current?.focus();
    }
  }

  async function handleStaffNoteSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const validated = validateRepairStaffNote(staffNote);
    if (!validated.ok) {
      setNoteErrorState({
        general: null,
        outdated: false,
        fields: { staffNote: validated.error },
      });
      staffNoteRef.current?.focus();
      return;
    }

    setBusyAction("note");
    setNoteFeedback(null);
    setNoteErrorState(EMPTY_ERROR_STATE);

    const result = await saveToApi(
      "PUT",
      `/api/admin/repairs/${repair.id}/note`,
      {
        staffNote: validated.value ?? "",
        version: repair.version,
      },
    );

    setBusyAction(null);

    if (result.status === "saved") {
      setNoteErrorState(EMPTY_ERROR_STATE);
      setNoteFeedback(
        validated.value === null
          ? "Đã xóa ghi chú nội bộ."
          : "Đã lưu ghi chú nội bộ.",
      );
      router.refresh();
      return;
    }

    const mapped = readRepairActionErrors(result);
    setNoteErrorState(mapped);
    if (mapped.outdated) {
      router.refresh();
    } else if (mapped.fields.staffNote) {
      staffNoteRef.current?.focus();
    }
  }

  const requiresNote =
    selectedStatus !== null && requiresRepairStatusNote(selectedStatus);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Cập nhật trạng thái</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {statusFeedback && (
            <p
              role="status"
              aria-live="polite"
              className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
            >
              <CheckCircle2Icon
                className="size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{statusFeedback}</span>
            </p>
          )}

          {statusErrorState.outdated && (
            <div
              role="alert"
              className="space-y-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
            >
              <p className="font-medium">{statusErrorState.general}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setStatusErrorState(EMPTY_ERROR_STATE);
                  router.refresh();
                }}
                className="min-h-10 gap-1.5 sm:min-h-8"
              >
                <RefreshCwIcon className="size-4" aria-hidden="true" />
                Tải lại phiếu
              </Button>
            </div>
          )}

          {!statusErrorState.outdated && statusErrorState.general && (
            <p role="alert" className="text-sm text-destructive">
              {statusErrorState.general}
            </p>
          )}

          {repair.allowedStatuses.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Phiếu đã ở trạng thái cuối ({REPAIR_STATUS_LABELS[repair.status]})
              và không thể chuyển tiếp.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {repair.allowedStatuses.map((status) => {
                const isTerminalReject = requiresRepairStatusNote(status);
                const isSelected = selectedStatus === status;
                return (
                  <Button
                    key={status}
                    type="button"
                    variant={
                      isTerminalReject
                        ? "outline"
                        : isSelected
                          ? "secondary"
                          : "default"
                    }
                    disabled={busy}
                    onClick={() => openStatusPanel(status)}
                    className="min-h-11 px-4 sm:min-h-9"
                  >
                    {REPAIR_STATUS_ACTION_LABELS[status]}
                  </Button>
                );
              })}
            </div>
          )}

          {selectedStatus && (
            <form
              onSubmit={handleStatusSubmit}
              noValidate
              className="space-y-4 rounded-lg border border-border bg-muted/30 p-4"
            >
              <div className="space-y-1">
                <h3 className="font-medium">
                  {REPAIR_STATUS_ACTION_LABELS[selectedStatus]}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {requiresNote
                    ? "Bắt buộc nhập lý do trước khi xác nhận."
                    : "Bạn có thể thêm ghi chú cho bước chuyển trạng thái này (chỉ lưu trong lịch sử nội bộ)."}
                </p>
              </div>

              <TextareaField
                ref={statusNoteRef}
                label={requiresNote ? "Lý do (bắt buộc)" : "Ghi chú (tùy chọn)"}
                name="statusNote"
                rows={3}
                required={requiresNote}
                maxLength={MAX_REPAIR_NOTE_LENGTH}
                disabled={busy}
                placeholder={
                  requiresNote
                    ? "Nhập lý do cụ thể…"
                    : "Ghi chú kiểm tra, linh kiện thay thế… (không bắt buộc)"
                }
                value={statusNote}
                error={statusErrorState.fields.note}
                onChange={(event) => {
                  setStatusNote(event.target.value);
                  if (statusErrorState.fields.note) {
                    setStatusErrorState(EMPTY_ERROR_STATE);
                  }
                }}
              />

              <div className="flex flex-wrap gap-2">
                <Button
                  type="submit"
                  disabled={busy}
                  className="min-h-11 px-4 sm:min-h-9"
                >
                  {busyAction === "status" ? "Đang lưu…" : "Xác nhận"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={closeStatusPanel}
                  className="min-h-11 px-4 sm:min-h-9"
                >
                  Đóng
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ghi chú nội bộ</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleStaffNoteSubmit}
            noValidate
            className="space-y-3"
          >
            {noteFeedback && (
              <p
                role="status"
                aria-live="polite"
                className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
              >
                <CheckCircle2Icon
                  className="size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{noteFeedback}</span>
              </p>
            )}

            {noteErrorState.outdated && (
              <div
                role="alert"
                className="space-y-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
              >
                <p className="font-medium">{noteErrorState.general}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setNoteErrorState(EMPTY_ERROR_STATE);
                    router.refresh();
                  }}
                  className="min-h-10 gap-1.5 sm:min-h-8"
                >
                  <RefreshCwIcon className="size-4" aria-hidden="true" />
                  Tải lại phiếu
                </Button>
              </div>
            )}

            {!noteErrorState.outdated && noteErrorState.general && (
              <p role="alert" className="text-sm text-destructive">
                {noteErrorState.general}
              </p>
            )}

            <TextareaField
              ref={staffNoteRef}
              label="Ghi chú nội bộ"
              name="staffNote"
              rows={4}
              maxLength={MAX_REPAIR_NOTE_LENGTH}
              disabled={busy}
              placeholder="Ghi chú kỹ thuật, chi phí dự kiến, hẹn khách… (chỉ nhân viên thấy)"
              hint="Để trống và lưu để xóa ghi chú."
              value={staffNote}
              error={noteErrorState.fields.staffNote}
              onChange={(event) => {
                setStaffNote(event.target.value);
                setNoteFeedback(null);
                if (noteErrorState.fields.staffNote) {
                  setNoteErrorState(EMPTY_ERROR_STATE);
                }
              }}
            />

            <Button
              type="submit"
              variant="outline"
              disabled={busy}
              className="min-h-11 px-4 sm:min-h-9"
            >
              {busyAction === "note" ? "Đang lưu…" : "Lưu ghi chú"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
