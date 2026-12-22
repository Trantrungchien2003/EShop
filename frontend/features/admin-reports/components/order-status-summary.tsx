import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import type { OrderStatusCounts, ReportOrderStatus } from "../types";

type OrderStatusSummaryProps = {
  orders: OrderStatusCounts;
};

const STATUS_ROWS: readonly { status: ReportOrderStatus; label: string }[] = [
  { status: "new", label: "Mới" },
  { status: "confirmed", label: "Đã xác nhận" },
  { status: "shipping", label: "Đang giao" },
  { status: "completed", label: "Hoàn tất" },
  { status: "cancelled", label: "Đã hủy" },
];

export function OrderStatusSummary({ orders }: OrderStatusSummaryProps) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Đơn hàng trong kỳ</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="font-heading text-2xl font-semibold proportional-nums">
          {orders.total}{" "}
          <span className="text-sm font-normal text-muted-foreground">
            đơn hàng
          </span>
        </p>

        <ul className="divide-y divide-border border-t border-border">
          {STATUS_ROWS.map(({ status, label }) => (
            <li
              key={status}
              className="flex min-w-0 items-center justify-between gap-3 py-1 sm:py-2"
            >
              <Link
                href={`/admin/orders?status=${status}`}
                className="inline-flex min-h-11 items-center text-sm text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-0"
              >
                {label}
              </Link>
              <span className="text-sm font-medium tabular-nums">
                {orders[status]}
              </span>
            </li>
          ))}
        </ul>

        <p className="text-xs text-muted-foreground">
          Trạng thái hiện tại của các đơn đặt trong kỳ.
        </p>
      </CardContent>
    </Card>
  );
}
