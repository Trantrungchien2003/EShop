import "server-only";

import { unstable_rethrow } from "next/navigation";

import { getFromApi } from "@/lib/api/server-api";
import { hasAnyRole, type Role } from "@/lib/auth/roles";

import type {
  DashboardData,
  DashboardReport,
  DashboardStatus,
  DashboardStockItem,
} from "./types";

/** The overview covers the last 30 days, today included. */
export const DASHBOARD_DAYS = 30;

const OPEN_REPAIR_STATUSES = ["received", "checking", "repairing", "ready"];

type Total = { total: number };
type TotalCount = { totalCount: number };

/** Loads only what the roles may see. One part failing leaves the others, and a lost session still signs out. */
export async function loadDashboard(
  roles: Role[],
  today: string,
): Promise<DashboardData> {
  const sales = hasAnyRole(roles, ["Sales"]);
  const warehouse = hasAnyRole(roles, ["Warehouse"]);
  const administrator = roles.includes("Administrator");

  const [
    orders,
    newLeads,
    pendingQuestions,
    lowReviews,
    repairs,
    ordersAwaitingSerials,
    lowStock,
    report,
  ] = await Promise.all([
    sales
      ? safely(() =>
          getFromApi<Record<DashboardStatus, number>>(
            "/api/admin/orders/counts",
          ),
        )
      : undefined,
    sales
      ? safely(
          async () =>
            (
              await required(
                getFromApi<{ new: number }>("/api/admin/leads/counts"),
              )
            ).new,
        )
      : undefined,
    sales
      ? safely(() =>
          countOf<TotalCount>(
            "/api/admin/questions?status=pending&pageSize=1",
            (page) => page.totalCount,
          ),
        )
      : undefined,
    sales ? safely(() => countLowReviews()) : undefined,
    sales || warehouse ? safely(() => countRepairs()) : undefined,
    sales || warehouse
      ? safely(() =>
          countOf<Total>(
            "/api/admin/stock/orders?pageSize=1",
            (page) => page.total,
          ),
        )
      : undefined,
    warehouse ? safely(() => loadLowStock()) : undefined,
    administrator ? safely(() => loadReport(today)) : undefined,
  ]);

  return {
    today,
    orders,
    newLeads,
    pendingQuestions,
    lowReviews,
    repairs,
    ordersAwaitingSerials,
    lowStock,
    report,
  };
}

/** "2026-12-24" minus 29 days, in calendar days. */
export function firstDayOf(today: string, days = DASHBOARD_DAYS): string {
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - (days - 1));
  return date.toISOString().slice(0, 10);
}

async function safely<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch (error) {
    unstable_rethrow(error);
    console.error("A part of the admin overview did not load.", error);
    return null;
  }
}

async function required<T>(promise: Promise<T | null>): Promise<T> {
  const value = await promise;
  if (value === null) throw new Error("The API answered 404.");
  return value;
}

async function countOf<T>(
  path: string,
  read: (page: T) => number,
): Promise<number> {
  return read(await required(getFromApi<T>(path)));
}

async function countLowReviews(): Promise<number> {
  const [one, two] = await Promise.all(
    [1, 2].map((rating) =>
      countOf<TotalCount>(
        `/api/admin/reviews?status=visible&rating=${rating}&pageSize=1`,
        (page) => page.totalCount,
      ),
    ),
  );
  return one + two;
}

async function countRepairs(): Promise<{ open: number; ready: number }> {
  const counts = await Promise.all(
    OPEN_REPAIR_STATUSES.map((status) =>
      countOf<Total>(
        `/api/admin/repairs?status=${status}&pageSize=1`,
        (page) => page.total,
      ),
    ),
  );
  return {
    open: counts.reduce((sum, count) => sum + count, 0),
    ready: counts[OPEN_REPAIR_STATUSES.indexOf("ready")],
  };
}

async function loadLowStock(): Promise<{
  total: number;
  items: DashboardStockItem[];
}> {
  const page = await required(
    getFromApi<{ total: number; items: DashboardStockItem[] }>(
      "/api/admin/stock?lowStock=true&pageSize=5",
    ),
  );
  return { total: page.total, items: page.items };
}

function loadReport(today: string): Promise<DashboardReport> {
  const query = new URLSearchParams({ from: firstDayOf(today), to: today });
  return required(
    getFromApi<DashboardReport>(`/api/admin/reports/sales?${query}`),
  );
}
