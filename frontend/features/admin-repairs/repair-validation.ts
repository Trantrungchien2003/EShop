import { getSaveErrorMessage, type SaveResult } from "@/lib/api/save-to-api";

import { requiresRepairStatusNote } from "./repair-labels";
import type { RepairStatus } from "./types";

export const MAX_REPAIR_NOTE_LENGTH = 2000;

export const OUTDATED_REPAIR_MESSAGE =
  "Phiếu này vừa được người khác cập nhật. Dữ liệu mới nhất đang được tải lại.";

export type RepairActionErrorState = {
  general: string | null;
  outdated: boolean;
  fields: {
    status?: string;
    note?: string;
    staffNote?: string;
  };
};

export type RepairStatusNoteValidation =
  { ok: true; value: string | null } | { ok: false; error: string };

export function validateRepairStatusNote(
  status: RepairStatus,
  rawNote: string,
): RepairStatusNoteValidation {
  const trimmed = rawNote.trim();
  if (requiresRepairStatusNote(status) && !trimmed) {
    return {
      ok: false,
      error:
        status === "rejected"
          ? "Vui lòng nhập lý do từ chối tiếp nhận."
          : "Vui lòng nhập lý do hủy phiếu.",
    };
  }

  if (trimmed.length > MAX_REPAIR_NOTE_LENGTH) {
    return {
      ok: false,
      error: "Ghi chú tối đa 2.000 ký tự.",
    };
  }

  return { ok: true, value: trimmed || null };
}

export function validateRepairStaffNote(
  rawNote: string,
): RepairStatusNoteValidation {
  const trimmed = rawNote.trim();
  if (trimmed.length > MAX_REPAIR_NOTE_LENGTH) {
    return {
      ok: false,
      error: "Ghi chú nội bộ tối đa 2.000 ký tự.",
    };
  }

  return { ok: true, value: trimmed || null };
}

function normalizeErrorKey(rawKey: string): string {
  if (!rawKey) return rawKey;
  return rawKey[0].toLowerCase() + rawKey.slice(1);
}

/** Maps a failed saveToApi response from repair status/note endpoints to Vietnamese errors. */
export function readRepairActionErrors(
  result: SaveResult,
  options?: { targetStatus?: RepairStatus },
): RepairActionErrorState {
  if (result.status === "saved") {
    return { general: null, outdated: false, fields: {} };
  }

  if (result.status === "outdated") {
    return {
      general: OUTDATED_REPAIR_MESSAGE,
      outdated: true,
      fields: {},
    };
  }

  if (result.status === "notFound") {
    return {
      general: "Phiếu sửa chữa không còn tồn tại.",
      outdated: false,
      fields: {},
    };
  }

  if (result.status !== "invalid") {
    return {
      general: getSaveErrorMessage(result),
      outdated: false,
      fields: {},
    };
  }

  const fields: RepairActionErrorState["fields"] = {};
  for (const rawKey of Object.keys(result.errors)) {
    const key = normalizeErrorKey(rawKey);
    if (key === "status") {
      fields.status = "Không thể chuyển sang trạng thái này.";
    } else if (key === "note") {
      fields.note =
        options?.targetStatus && requiresRepairStatusNote(options.targetStatus)
          ? "Vui lòng nhập lý do (tối đa 2.000 ký tự)."
          : "Ghi chú tối đa 2.000 ký tự.";
    } else if (key === "staffNote") {
      fields.staffNote = "Ghi chú nội bộ tối đa 2.000 ký tự.";
    }
  }

  return {
    general:
      fields.status ??
      (Object.keys(fields).length > 0 ? null : getSaveErrorMessage(result)),
    outdated: false,
    fields,
  };
}
