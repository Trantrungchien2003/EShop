"use client";

import { CheckCircle2Icon, RefreshCwIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { SelectField } from "@/components/select-field";
import { TextareaField } from "@/components/textarea-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelectOption } from "@/components/ui/native-select";

import { updateLead } from "../lead-api";
import { LEAD_STATUS_LABELS } from "../lead-labels";
import {
  readLeadUpdateErrors,
  type LeadUpdateErrorState,
} from "../lead-messages";
import type { LeadAssignee, LeadDetail, LeadStatus } from "../types";

type LeadUpdateFormProps = {
  lead: LeadDetail;
  assignees: LeadAssignee[];
};

const EMPTY_ERROR_STATE: LeadUpdateErrorState = {
  general: null,
  outdated: false,
  fields: {},
};

const EDITABLE_STATUSES: readonly Exclude<LeadStatus, "converted">[] = [
  "new",
  "contacted",
  "closed",
];

export function LeadUpdateForm({ lead, assignees }: LeadUpdateFormProps) {
  const router = useRouter();
  const isConverted = lead.status === "converted";

  const [prevVersion, setPrevVersion] = useState(lead.version);
  const [status, setStatus] = useState<LeadStatus>(lead.status);
  const [assignedToId, setAssignedToId] = useState(
    lead.assignedTo ? String(lead.assignedTo.id) : "",
  );
  const [staffNote, setStaffNote] = useState(lead.staffNote ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorState, setErrorState] =
    useState<LeadUpdateErrorState>(EMPTY_ERROR_STATE);

  if (lead.version !== prevVersion) {
    setPrevVersion(lead.version);
    setStatus(lead.status);
    setAssignedToId(lead.assignedTo ? String(lead.assignedTo.id) : "");
    setStaffNote(lead.staffNote ?? "");
  }

  const hasCurrentAssigneeInList =
    lead.assignedTo === null ||
    assignees.some((item) => item.id === lead.assignedTo?.id);

  function handleReload() {
    setErrorState(EMPTY_ERROR_STATE);
    setSaved(false);
    router.refresh();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const trimmedNote = staffNote.trim();
    if (trimmedNote.length > 2000) {
      setErrorState({
        general: "Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.",
        outdated: false,
        fields: { staffNote: "Ghi chú nội bộ tối đa 2.000 ký tự." },
      });
      return;
    }

    setSaving(true);
    setSaved(false);
    setErrorState(EMPTY_ERROR_STATE);

    const result = await updateLead(lead.id, {
      status: isConverted ? "converted" : status,
      assignedToId: assignedToId ? Number(assignedToId) : null,
      staffNote: trimmedNote || null,
      version: lead.version,
    });

    setSaving(false);

    if (result.status === "saved") {
      setSaved(true);
      router.refresh();
      return;
    }

    setErrorState(readLeadUpdateErrors(result));
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Xử lý yêu cầu</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {saved && (
            <p
              role="status"
              aria-live="polite"
              className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
            >
              <CheckCircle2Icon
                className="size-4 shrink-0"
                aria-hidden="true"
              />
              <span>Đã lưu thay đổi.</span>
            </p>
          )}

          {errorState.outdated && (
            <div
              role="alert"
              className="space-y-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
            >
              <p className="font-medium">{errorState.general}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleReload}
                className="min-h-10 gap-1.5 sm:min-h-8"
              >
                <RefreshCwIcon className="size-4" aria-hidden="true" />
                Tải lại trang
              </Button>
            </div>
          )}

          {!errorState.outdated && errorState.general && (
            <p role="alert" className="text-sm text-destructive">
              {errorState.general}
            </p>
          )}

          <SelectField
            label="Trạng thái"
            name="status"
            value={isConverted ? "converted" : status}
            disabled={saving || isConverted}
            hint={
              isConverted
                ? "Yêu cầu đã tạo đơn hàng nên giữ nguyên trạng thái Đã tạo đơn."
                : undefined
            }
            error={errorState.fields.status}
            className="[&_select]:min-h-10 sm:[&_select]:min-h-8"
            onChange={(event) => {
              setStatus(event.target.value as LeadStatus);
              setSaved(false);
            }}
          >
            {isConverted ? (
              <NativeSelectOption value="converted">
                {LEAD_STATUS_LABELS.converted}
              </NativeSelectOption>
            ) : (
              EDITABLE_STATUSES.map((itemStatus) => (
                <NativeSelectOption key={itemStatus} value={itemStatus}>
                  {LEAD_STATUS_LABELS[itemStatus]}
                </NativeSelectOption>
              ))
            )}
          </SelectField>

          <SelectField
            label="Nhân viên phụ trách"
            name="assignedToId"
            value={assignedToId}
            disabled={saving}
            error={errorState.fields.assignedToId}
            className="[&_select]:min-h-10 sm:[&_select]:min-h-8"
            onChange={(event) => {
              setAssignedToId(event.target.value);
              setSaved(false);
            }}
          >
            <NativeSelectOption value="">Chưa phân công</NativeSelectOption>
            {!hasCurrentAssigneeInList && lead.assignedTo && (
              <NativeSelectOption value={String(lead.assignedTo.id)}>
                {lead.assignedTo.email} (đã khóa)
              </NativeSelectOption>
            )}
            {assignees.map((assignee) => (
              <NativeSelectOption key={assignee.id} value={String(assignee.id)}>
                {assignee.email}
              </NativeSelectOption>
            ))}
          </SelectField>

          <TextareaField
            label="Ghi chú nội bộ"
            name="staffNote"
            rows={4}
            maxLength={2000}
            disabled={saving}
            placeholder="Ghi nhận trao đổi với khách, giá báo, thời gian gọi lại…"
            value={staffNote}
            error={errorState.fields.staffNote}
            onChange={(event) => {
              setStaffNote(event.target.value);
              setSaved(false);
            }}
          />

          <Button
            type="submit"
            disabled={saving}
            className="min-h-10 px-5 sm:min-h-8"
          >
            {saving ? "Đang lưu…" : "Lưu thay đổi"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
