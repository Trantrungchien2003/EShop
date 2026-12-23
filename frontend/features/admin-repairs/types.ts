export type RepairStatus =
  | "received"
  | "checking"
  | "repairing"
  | "ready"
  | "returned"
  | "rejected"
  | "cancelled";

export type AdminRepairSummary = {
  id: number;
  code: string;
  status: RepairStatus;
  customerName: string;
  phone: string;
  productName: string | null;
  productText: string | null;
  serialNumber: string | null;
  isUnderWarranty: boolean | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminRepairPage = {
  items: AdminRepairSummary[];
  total: number;
  page: number;
  pageSize: number;
};

export type AdminRepairProduct = {
  id: number;
  sku: string;
  name: string;
};

export type AdminRepairWarranty = {
  startDate: string;
  endDate: string;
  isCovered: boolean;
};

export type AdminRepairLog = {
  status: RepairStatus;
  note: string | null;
  userEmail: string | null;
  createdAt: string;
};

export type AdminRepairDetail = {
  id: number;
  code: string;
  version: string;
  status: RepairStatus;
  language: string;
  customerName: string;
  phone: string;
  email: string | null;
  serialNumber: string | null;
  productText: string | null;
  problem: string;
  staffNote: string | null;
  createdAt: string;
  updatedAt: string;
  product: AdminRepairProduct | null;
  warranty: AdminRepairWarranty | null;
  chatNumber: number | null;
  allowedStatuses: RepairStatus[];
  history: AdminRepairLog[];
};
