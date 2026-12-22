import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { OrderList } from "@/features/admin-orders/components/order-list";
import {
  ORDERS_PATH,
  readOrderFilters,
  toOrderApiQueryString,
  toOrderQueryString,
} from "@/features/admin-orders/order-filters";
import type { OrderCounts, OrderPage } from "@/features/admin-orders/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Đơn hàng" };

type OrdersPageProps = PageProps<"/admin/orders">;

export default function OrdersPage({ searchParams }: OrdersPageProps) {
  return (
    <RoleGate allowed={["Sales"]}>
      <Orders searchParams={searchParams} />
    </RoleGate>
  );
}

async function Orders({ searchParams }: Pick<OrdersPageProps, "searchParams">) {
  const filters = readOrderFilters(await searchParams);
  const [orders, counts] = await Promise.all([
    getFromApi<OrderPage>(`/api/admin/orders${toOrderApiQueryString(filters)}`),
    getFromApi<OrderCounts>("/api/admin/orders/counts"),
  ]);

  if (!orders || !counts) {
    throw new Error("The order list is missing in the API.");
  }

  const lastPage = Math.max(1, Math.ceil(orders.totalCount / orders.pageSize));
  if (filters.page > lastPage) {
    redirect(ORDERS_PATH + toOrderQueryString({ ...filters, page: lastPage }));
  }

  return <OrderList orders={orders} counts={counts} filters={filters} />;
}
