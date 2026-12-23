import { Pagination } from "@/components/pagination";

import {
  PENDING_SERIAL_ORDERS_PATH,
  toPendingSerialOrdersQueryString,
} from "../serial-filters";
import type { PendingSerialOrdersPage } from "../types";
import { PendingOrderCard } from "./pending-order-card";

type PendingSerialOrdersListProps = {
  orders: PendingSerialOrdersPage;
  canOpenOrders: boolean;
};

export function PendingSerialOrdersList({
  orders,
  canOpenOrders,
}: PendingSerialOrdersListProps) {
  const pageCount =
    orders.pageSize > 0 ? Math.ceil(orders.total / orders.pageSize) : 0;

  return (
    <div className="min-w-0 space-y-6">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold">Đơn chờ serial</h1>
        <p className="text-sm text-muted-foreground">
          Các đơn hàng đã xác nhận còn thiếu số serial (sắp cũ nhất trước). Nhập
          hoặc quét mã vạch serial cho từng sản phẩm trước khi giao.
        </p>
      </div>

      <p className="text-sm text-muted-foreground">
        {orders.total} đơn đang chờ gán serial
      </p>

      {orders.items.length === 0 ? (
        <div className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          Không có đơn nào đang chờ gán serial.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.items.map((order) => (
            <PendingOrderCard
              key={order.orderId}
              order={order}
              canOpenOrders={canOpenOrders}
            />
          ))}
        </div>
      )}

      <Pagination
        page={orders.page}
        pageCount={pageCount}
        getHref={(page) =>
          `${PENDING_SERIAL_ORDERS_PATH}${toPendingSerialOrdersQueryString(page)}`
        }
      />
    </div>
  );
}
