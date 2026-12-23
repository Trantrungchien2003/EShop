import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { OrderDetailView } from "@/features/admin-orders/components/order-detail-view";
import type { OrderDetail } from "@/features/admin-orders/types";
import { OrderSerialsSection } from "@/features/serials/components/order-serials-section";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Chi tiết đơn hàng" };

type OrderDetailPageProps = PageProps<"/admin/orders/[id]">;

export default function OrderDetailPage({ params }: OrderDetailPageProps) {
  return (
    <RoleGate allowed={["Sales"]}>
      <OrderDetailContent params={params} />
    </RoleGate>
  );
}

async function OrderDetailContent({
  params,
}: Pick<OrderDetailPageProps, "params">) {
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) notFound();

  const order = await getFromApi<OrderDetail>(
    `/api/admin/orders/${encodeURIComponent(id)}`,
  );
  if (!order) notFound();

  const serialItems =
    order.status === "confirmed"
      ? order.items
          .filter((item) => item.tracksSerials)
          .map((item) => ({
            itemId: item.id,
            productId: item.productId,
            sku: item.sku,
            name: item.name,
            quantity: item.quantity,
            serialNumbers: item.serialNumbers,
          }))
      : [];

  return (
    <OrderDetailView
      order={order}
      serialsSection={
        serialItems.length > 0 ? (
          <OrderSerialsSection
            orderId={order.id}
            version={order.version}
            items={serialItems}
          />
        ) : undefined
      }
    />
  );
}
