import type { StockMovementKind, StockRemovalReason } from "./types";

export const STOCK_MOVEMENT_KIND_LABELS: Record<StockMovementKind, string> = {
  opening: "Tồn đầu kỳ",
  receipt: "Nhập kho",
  removal: "Xuất kho",
  correction: "Điều chỉnh",
  orderConfirmed: "Duyệt đơn",
  orderCancelled: "Hủy đơn",
};

export const STOCK_REMOVAL_REASON_LABELS: Record<StockRemovalReason, string> = {
  damaged: "Hỏng",
  lost: "Mất",
  returnedToSupplier: "Trả nhà cung cấp",
  other: "Khác",
};

export const STOCK_REMOVAL_REASON_OPTIONS: readonly {
  value: StockRemovalReason;
  label: string;
}[] = [
  { value: "damaged", label: STOCK_REMOVAL_REASON_LABELS.damaged },
  { value: "lost", label: STOCK_REMOVAL_REASON_LABELS.lost },
  {
    value: "returnedToSupplier",
    label: STOCK_REMOVAL_REASON_LABELS.returnedToSupplier,
  },
  { value: "other", label: STOCK_REMOVAL_REASON_LABELS.other },
];

export function getMovementKindLabel(kind: StockMovementKind): string {
  return STOCK_MOVEMENT_KIND_LABELS[kind];
}

export function getRemovalReasonLabel(
  reason: StockRemovalReason | null,
): string {
  return reason ? STOCK_REMOVAL_REASON_LABELS[reason] : "—";
}

/** Formats a movement quantity with a leading + or Unicode minus (−). */
export function formatQuantityDelta(quantity: number): string {
  if (quantity > 0) return `+${quantity}`;
  if (quantity < 0) return `−${Math.abs(quantity)}`;
  return "0";
}

export function formatMovementActor(userEmail: string | null): string {
  const trimmed = userEmail?.trim();
  return trimmed ? trimmed : "Hệ thống";
}
