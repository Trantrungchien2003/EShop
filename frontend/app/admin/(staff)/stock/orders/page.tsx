import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { PendingSerialOrdersList } from "@/features/serials/components/pending-serial-orders-list";
import {
  PENDING_SERIAL_ORDERS_PATH,
  readPendingSerialOrdersPage,
  toPendingSerialOrdersApiQueryString,
  toPendingSerialOrdersQueryString,
} from "@/features/serials/serial-filters";
import type { PendingSerialOrdersPage } from "@/features/serials/types";
import { getFromApi } from "@/lib/api/server-api";
import { requireStaff } from "@/lib/auth/current-user";
import { hasAnyRole } from "@/lib/auth/roles";

export const metadata: Metadata = { title: "Đơn chờ serial" };

type PendingSerialOrdersPageProps = PageProps<"/admin/stock/orders">;

export default function AdminPendingSerialOrdersPage({
  searchParams,
}: PendingSerialOrdersPageProps) {
  return (
    <RoleGate allowed={["Sales", "Warehouse"]}>
      <PendingSerialOrdersContent searchParams={searchParams} />
    </RoleGate>
  );
}

async function PendingSerialOrdersContent({
  searchParams,
}: Pick<PendingSerialOrdersPageProps, "searchParams">) {
  const page = readPendingSerialOrdersPage(await searchParams);
  const [{ roles }, orders] = await Promise.all([
    requireStaff(),
    getFromApi<PendingSerialOrdersPage>(
      `/api/admin/stock/orders${toPendingSerialOrdersApiQueryString(page)}`,
    ),
  ]);
  if (!orders) {
    throw new Error("The pending serial orders list is missing in the API.");
  }

  const lastPage = Math.max(
    1,
    orders.pageSize > 0 ? Math.ceil(orders.total / orders.pageSize) : 1,
  );
  if (page > lastPage) {
    redirect(
      `${PENDING_SERIAL_ORDERS_PATH}${toPendingSerialOrdersQueryString(lastPage)}`,
    );
  }

  return (
    <PendingSerialOrdersList
      orders={orders}
      canOpenOrders={hasAnyRole(roles, ["Sales"])}
    />
  );
}
