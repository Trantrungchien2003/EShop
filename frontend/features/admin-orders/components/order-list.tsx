import Form from "next/form";
import Link from "next/link";

import { Pagination } from "@/components/pagination";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPrice, fromApiCurrency } from "@/lib/format-price";
import { cn } from "@/lib/utils";
import { formatVietnamTime } from "@/lib/vietnam-time";

import {
  ORDERS_PATH,
  toOrderQueryString,
  type OrderFilters,
} from "../order-filters";
import {
  buildTelHref,
  getTotalOrderCount,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_SHORT_LABELS,
} from "../order-labels";
import type { OrderCounts, OrderPage, OrderStatus } from "../types";
import { OrderStatusBadge, PaymentStatusBadge } from "./order-status-badge";

type OrderListProps = {
  orders: OrderPage;
  counts: OrderCounts;
  filters: OrderFilters;
};

type StatusTab = {
  status: "" | OrderStatus;
  label: string;
  count: number;
};

export function OrderList({ orders, counts, filters }: OrderListProps) {
  const pageCount =
    orders.pageSize > 0 ? Math.ceil(orders.totalCount / orders.pageSize) : 0;

  const statusTabs: StatusTab[] = [
    { status: "new", label: ORDER_STATUS_LABELS.new, count: counts.new },
    {
      status: "confirmed",
      label: ORDER_STATUS_LABELS.confirmed,
      count: counts.confirmed,
    },
    {
      status: "shipping",
      label: ORDER_STATUS_LABELS.shipping,
      count: counts.shipping,
    },
    {
      status: "completed",
      label: ORDER_STATUS_LABELS.completed,
      count: counts.completed,
    },
    {
      status: "cancelled",
      label: ORDER_STATUS_LABELS.cancelled,
      count: counts.cancelled,
    },
    { status: "", label: "Tất cả", count: getTotalOrderCount(counts) },
  ];

  const hasFilters = Boolean(filters.search || filters.paymentStatus);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-2xl font-semibold">Đơn hàng</h1>
      </div>

      <nav
        aria-label="Trạng thái đơn hàng"
        className="flex flex-wrap items-center gap-1.5 border-b border-border pb-3"
      >
        {statusTabs.map((tab) => {
          const isActive = filters.status === tab.status;
          const href = `${ORDERS_PATH}${toOrderQueryString({
            ...filters,
            status: tab.status,
            page: 1,
          })}`;
          return (
            <Link
              key={tab.status || "all"}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                buttonVariants({
                  variant: isActive ? "default" : "ghost",
                  size: "sm",
                }),
                "min-h-10 gap-1.5 px-3 sm:min-h-8",
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-xs tabular-nums",
                  isActive
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {tab.count}
              </span>
            </Link>
          );
        })}
      </nav>

      <Form
        key={toOrderQueryString(filters)}
        action={ORDERS_PATH}
        className="flex flex-wrap items-center gap-2"
      >
        {filters.status && (
          <input type="hidden" name="status" value={filters.status} />
        )}
        <Input
          type="search"
          name="search"
          defaultValue={filters.search}
          maxLength={100}
          placeholder="Tìm theo mã đơn, SĐT hoặc tên khách"
          aria-label="Tìm đơn hàng"
          className="min-h-10 min-w-44 flex-1 sm:min-h-8 sm:max-w-xs"
        />
        <NativeSelect
          name="paymentStatus"
          defaultValue={filters.paymentStatus}
          aria-label="Lọc theo trạng thái thanh toán"
          className="w-full sm:w-auto [&_select]:min-h-10 sm:[&_select]:min-h-8"
        >
          <NativeSelectOption value="">Tất cả thanh toán</NativeSelectOption>
          <NativeSelectOption value="unpaid">
            Chưa thanh toán
          </NativeSelectOption>
          <NativeSelectOption value="paid">Đã thanh toán</NativeSelectOption>
        </NativeSelect>
        <Button type="submit" className="min-h-10 px-4 sm:min-h-8">
          Tìm
        </Button>
        {hasFilters && (
          <Link
            href={`${ORDERS_PATH}${toOrderQueryString({
              status: filters.status,
              paymentStatus: "",
              search: "",
              page: 1,
            })}`}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "min-h-10 sm:min-h-8",
            )}
          >
            Xóa bộ lọc
          </Link>
        )}
      </Form>

      <p className="text-sm text-muted-foreground">
        {orders.totalCount} đơn hàng
      </p>

      {orders.items.length === 0 ? (
        <p className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          {hasFilters || filters.status
            ? "Không tìm thấy đơn hàng phù hợp."
            : "Chưa có đơn hàng nào."}
        </p>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {orders.items.map((order) => (
              <Card key={order.id} size="sm">
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`${ORDERS_PATH}/${order.id}`}
                        className="font-mono text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        {order.code}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {formatVietnamTime(order.createdAt)}
                      </p>
                    </div>
                    <OrderStatusBadge status={order.status} />
                  </div>

                  <div className="space-y-1 text-sm">
                    <p className="font-medium break-words">
                      {order.customerName}
                    </p>
                    <p>
                      <a
                        href={buildTelHref(order.phone)}
                        className="inline-flex min-h-10 items-center text-primary underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        {order.phone}
                      </a>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
                    <div className="space-y-1">
                      <p className="font-semibold tabular-nums">
                        {formatPrice(
                          order.total,
                          fromApiCurrency(order.currency),
                        )}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs text-muted-foreground">
                          {PAYMENT_METHOD_SHORT_LABELS[order.paymentMethod]}
                        </span>
                        <PaymentStatusBadge status={order.paymentStatus} />
                      </div>
                    </div>
                    <Link
                      href={`${ORDERS_PATH}/${order.id}`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "min-h-10 px-3",
                      )}
                    >
                      Chi tiết
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã đơn</TableHead>
                  <TableHead>Khách hàng</TableHead>
                  <TableHead>Tổng tiền</TableHead>
                  <TableHead>Thanh toán</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Thời gian</TableHead>
                  <TableHead className="text-right">
                    <span className="sr-only">Thao tác</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.items.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <Link
                        href={`${ORDERS_PATH}/${order.id}`}
                        className="font-mono font-medium text-primary underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        {order.code}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {order.itemCount} sản phẩm
                      </div>
                    </TableCell>
                    <TableCell className="min-w-44 whitespace-normal">
                      <div className="font-medium break-words">
                        {order.customerName}
                      </div>
                      <a
                        href={buildTelHref(order.phone)}
                        className="text-xs text-primary underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        {order.phone}
                      </a>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      <div className="font-medium">
                        {formatPrice(
                          order.total,
                          fromApiCurrency(order.currency),
                        )}
                      </div>
                      {order.amountDue > 0 &&
                        order.status !== "cancelled" &&
                        order.amountDue !== order.total && (
                          <div className="text-xs text-muted-foreground">
                            Còn thu:{" "}
                            {formatPrice(
                              order.amountDue,
                              fromApiCurrency(order.currency),
                            )}
                          </div>
                        )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-start gap-1">
                        <PaymentStatusBadge status={order.paymentStatus} />
                        <span className="text-xs text-muted-foreground">
                          {PAYMENT_METHOD_SHORT_LABELS[order.paymentMethod]}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <OrderStatusBadge status={order.status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">
                      {formatVietnamTime(order.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        href={`${ORDERS_PATH}/${order.id}`}
                        aria-label={`Xem đơn hàng ${order.code}`}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                        )}
                      >
                        Chi tiết
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <Pagination
        page={orders.page}
        pageCount={pageCount}
        getHref={(page) =>
          `${ORDERS_PATH}${toOrderQueryString({ ...filters, page })}`
        }
      />
    </div>
  );
}
