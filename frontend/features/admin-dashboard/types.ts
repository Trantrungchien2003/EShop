import type { ApiCurrency } from "@/lib/format-price";

export type DashboardStatus =
  "new" | "confirmed" | "shipping" | "completed" | "cancelled";

/** The parts of GET /api/admin/reports/sales the overview shows. */
export type DashboardReport = {
  from: string;
  to: string;
  sales: {
    currency: ApiCurrency;
    completedOrders: number;
    completedTotal: number;
  }[];
  orders: Record<DashboardStatus, number> & { total: number };
  days: {
    date: string;
    orders: number;
    completedVnd: number;
    completedUsd: number;
  }[];
  bestSellers: {
    productId: number;
    sku: string;
    name: string;
    quantity: number;
    salesVnd: number;
    salesUsd: number;
  }[];
};

export type DashboardStockItem = {
  productId: number;
  sku: string;
  name: string;
  stock: number;
  lowStockLevel: number | null;
};

/** What the overview shows. A part the person may not see is undefined; one that failed to load is null. */
export type DashboardData = {
  today: string;
  orders?: Record<DashboardStatus, number> | null;
  newLeads?: number | null;
  pendingQuestions?: number | null;
  lowReviews?: number | null;
  repairs?: { open: number; ready: number } | null;
  ordersAwaitingSerials?: number | null;
  lowStock?: { total: number; items: DashboardStockItem[] } | null;
  report?: DashboardReport | null;
};
