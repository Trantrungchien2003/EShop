import type { ApiCurrency } from "@/lib/format-price";

export type ReportOrderStatus =
  "new" | "confirmed" | "shipping" | "completed" | "cancelled";

export type ReportLeadSource = "quoteForm" | "consultationForm" | "chat";

export type CurrencySalesSummary = {
  currency: ApiCurrency;
  completedOrders: number;
  completedTotal: number;
  completedShipping: number;
  openOrders: number;
  openTotal: number;
  collected: number;
};

export type OrderStatusCounts = {
  new: number;
  confirmed: number;
  shipping: number;
  completed: number;
  cancelled: number;
  total: number;
};

export type LeadSourceSummary = {
  source: ReportLeadSource | (string & {});
  total: number;
  converted: number;
};

export type LeadReportSummary = {
  total: number;
  converted: number;
  bySource: LeadSourceSummary[];
};

export type DailySalesPoint = {
  date: string;
  orders: number;
  completedVnd: number;
  completedUsd: number;
};

export type BestSellerItem = {
  productId: number;
  sku: string;
  name: string;
  quantity: number;
  orders: number;
  salesVnd: number;
  salesUsd: number;
};

export type SalesReport = {
  from: string;
  to: string;
  sales: CurrencySalesSummary[];
  orders: OrderStatusCounts;
  leads: LeadReportSummary;
  days: DailySalesPoint[];
  bestSellers: BestSellerItem[];
};
