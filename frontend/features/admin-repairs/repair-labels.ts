import type { RepairStatus } from "./types";

export const REPAIR_STATUS_LABELS: Record<RepairStatus, string> = {
  received: "Đã tiếp nhận",
  checking: "Đang kiểm tra",
  repairing: "Đang sửa chữa",
  ready: "Sẵn sàng trả máy",
  returned: "Đã trả máy",
  rejected: "Từ chối tiếp nhận",
  cancelled: "Đã hủy",
};

export const REPAIR_STATUS_ACTION_LABELS: Record<RepairStatus, string> = {
  received: "Đã tiếp nhận",
  checking: "Chuyển sang Đang kiểm tra",
  repairing: "Chuyển sang Đang sửa chữa",
  ready: "Sẵn sàng trả máy",
  returned: "Xác nhận đã trả máy",
  rejected: "Từ chối tiếp nhận",
  cancelled: "Hủy phiếu",
};

export function requiresRepairStatusNote(status: RepairStatus): boolean {
  return status === "rejected" || status === "cancelled";
}

export function getRepairStatusLabel(status: RepairStatus): string {
  return REPAIR_STATUS_LABELS[status];
}

export function getRepairLanguageLabel(language: string): string {
  const normalized = language.trim().toLowerCase();
  if (normalized === "vi") return "Tiếng Việt";
  if (normalized === "en") return "Tiếng Anh";
  return language;
}

export function formatRepairActor(userEmail: string | null): string {
  const trimmed = userEmail?.trim();
  return trimmed ? trimmed : "Khách hàng";
}
