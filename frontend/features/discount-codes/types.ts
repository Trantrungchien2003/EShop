export type DiscountCodeKind = "percent" | "amount";

export type DiscountCodeStatus =
  "upcoming" | "running" | "ended" | "inactive" | "usedUp";

export type DiscountCodeSummary = {
  id: number;
  code: string;
  kind: DiscountCodeKind;
  percent: number | null;
  amountVnd: number | null;
  amountUsd: number | null;
  minOrderVnd: number | null;
  minOrderUsd: number | null;
  startAt: string;
  endAt: string;
  maxUses: number | null;
  usedCount: number;
  isActive: boolean;
  status: DiscountCodeStatus;
  createdAt: string;
};

export type DiscountCodeDetail = DiscountCodeSummary & {
  note: string | null;
  version: string;
};

export type DiscountCodePage = {
  items: DiscountCodeSummary[];
  total: number;
  page: number;
  pageSize: number;
};

export type SaveDiscountCodePayload = {
  code: string;
  kind: DiscountCodeKind;
  percent: number | null;
  amountVnd: number | null;
  amountUsd: number | null;
  minOrderVnd: number | null;
  minOrderUsd: number | null;
  startAt: string;
  endAt: string;
  maxUses: number | null;
  isActive: boolean;
  note: string | null;
  version?: string;
};
