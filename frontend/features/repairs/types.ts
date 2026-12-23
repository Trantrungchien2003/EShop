import type { Dictionary } from "@/lib/i18n/get-dictionary";

export type RepairStatus =
  | "received"
  | "checking"
  | "repairing"
  | "ready"
  | "returned"
  | "rejected"
  | "cancelled";

export const REPAIR_PROGRESS_STEPS: readonly RepairStatus[] = [
  "received",
  "checking",
  "repairing",
  "ready",
  "returned",
];

export type RepairTrackingEvent = {
  status: RepairStatus;
  createdAt: string;
};

export type RepairTrackingInfo = {
  code: string;
  status: RepairStatus;
  createdAt: string;
  updatedAt: string;
  productName: string | null;
  productText: string | null;
  serialNumber: string | null;
  isUnderWarranty: boolean | null;
  history: RepairTrackingEvent[];
};

export type RepairRequestLabels = Dictionary["repairRequest"] & {
  home: string;
  breadcrumbNav: string;
};

export type RepairTrackingLabels = Dictionary["repairTracking"] & {
  home: string;
  breadcrumbNav: string;
};
