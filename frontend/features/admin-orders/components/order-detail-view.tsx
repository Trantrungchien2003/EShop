import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  ExternalLinkIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

import { ORDERS_PATH } from "../order-filters";
import { formatOrderHistoryEntry } from "../order-history";
import {
  buildTelHref,
  formatFullAddress,
  formatOrderItemWarranty,
  getLanguageLabel,
  PAYMENT_METHOD_LABELS,
} from "../order-labels";
import type { OrderDetail } from "../types";
import { CopyButton } from "./copy-button";
import { OrderActions } from "./order-actions";
import { OrderStatusBadge, PaymentStatusBadge } from "./order-status-badge";

type OrderDetailViewProps = {
  order: OrderDetail;
  serialsSection?: ReactNode;
};

export function OrderDetailView({
  order,
  serialsSection,
}: OrderDetailViewProps) {
  const fullAddress = formatFullAddress(
    order.address,
    order.province,
    order.countryCode,
  );

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          href={ORDERS_PATH}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "-ml-2 min-h-10 gap-1.5 sm:min-h-8",
          )}
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          Danh sách đơn hàng
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading font-mono text-2xl font-semibold">
                {order.code}
              </h1>
              <OrderStatusBadge status={order.status} />
              <PaymentStatusBadge status={order.paymentStatus} />
            </div>
            <p className="text-sm text-muted-foreground">
              Tạo lúc {formatVietnamTime(order.createdAt)} · Ngôn ngữ:{" "}
              {getLanguageLabel(order.language)}
            </p>
          </div>

          {order.leadId !== null && (
            <Link
              href={`/admin/leads/${order.leadId}`}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "min-h-10 gap-1.5 sm:min-h-8",
              )}
            >
              <span>Xem yêu cầu báo giá #{order.leadId}</span>
              <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Thông tin khách hàng</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-muted-foreground">Người nhận</dt>
                  <dd className="mt-0.5 font-medium break-words">
                    {order.customerName}
                  </dd>
                </div>

                <div>
                  <dt className="text-muted-foreground">Số điện thoại</dt>
                  <dd className="mt-1 flex flex-wrap items-center gap-2">
                    <a
                      href={buildTelHref(order.phone)}
                      className="inline-flex min-h-10 items-center font-medium text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none sm:min-h-8"
                    >
                      {order.phone}
                    </a>
                    <CopyButton value={order.phone} label="số điện thoại" />
                    <Link
                      className="text-xs text-primary-text hover:underline"
                      href={
                        "/admin/customers/profile?phone=" +
                        encodeURIComponent(order.phone)
                      }
                    >
                      Hồ sơ khách
                    </Link>
                  </dd>
                </div>

                {order.email && (
                  <div>
                    <dt className="text-muted-foreground">Email</dt>
                    <dd className="mt-0.5 break-all">
                      <a
                        href={`mailto:${order.email}`}
                        className="text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                      >
                        {order.email}
                      </a>
                    </dd>
                  </div>
                )}

                <div>
                  <dt className="text-muted-foreground">Địa chỉ giao hàng</dt>
                  <dd className="mt-1 flex flex-wrap items-start justify-between gap-2">
                    <span className="min-w-0 flex-1 break-words">
                      {fullAddress}
                    </span>
                    <CopyButton value={fullAddress} label="địa chỉ giao hàng" />
                  </dd>
                </div>

                {order.note && (
                  <div>
                    <dt className="text-muted-foreground">Ghi chú của khách</dt>
                    <dd className="mt-1 rounded-md border border-border bg-muted/40 p-2.5 break-words whitespace-pre-wrap">
                      {order.note}
                    </dd>
                  </div>
                )}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sản phẩm ({order.items.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="divide-y divide-border md:hidden">
                {order.items.map((item) => {
                  const lowStock =
                    order.status === "new" && item.stock < item.quantity;
                  const showSerials =
                    item.tracksSerials || item.serialNumbers.length > 0;
                  return (
                    <div
                      key={item.id}
                      className="space-y-2 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-start gap-3">
                        {item.imageUrl ? (
                          <Image
                            src={item.imageUrl}
                            alt=""
                            width={48}
                            height={48}
                            className="size-12 shrink-0 rounded-md bg-muted object-contain"
                          />
                        ) : (
                          <div
                            className="size-12 shrink-0 rounded-md bg-muted"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-medium break-words">
                              {item.name}
                            </p>
                            {item.tracksSerials && (
                              <Badge variant="outline">Serial</Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {item.sku}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatOrderItemWarranty(item.warrantyMonths)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
                            {item.discountPercent > 0 && (
                              <>
                                <span className="text-xs text-muted-foreground line-through">
                                  {formatPrice(
                                    item.originalUnitPrice,
                                    fromApiCurrency(order.currency),
                                  )}
                                </span>
                                <Badge variant="destructive">
                                  -{item.discountPercent}%
                                </Badge>
                              </>
                            )}
                            <span>
                              {formatPrice(
                                item.unitPrice,
                                fromApiCurrency(order.currency),
                              )}{" "}
                              × {item.quantity}
                            </span>
                          </div>
                          {item.codeDiscount > 0 && (
                            <p className="text-xs font-medium text-destructive tabular-nums">
                              Mã giảm giá: −
                              {formatPrice(
                                item.codeDiscount,
                                fromApiCurrency(order.currency),
                              )}
                            </p>
                          )}
                          <p
                            className={cn(
                              "text-xs",
                              lowStock
                                ? "font-medium text-destructive"
                                : "text-muted-foreground",
                            )}
                          >
                            Tồn kho hiện tại: {item.stock}
                          </p>
                        </div>
                        <p className="font-semibold tabular-nums">
                          {formatPrice(
                            item.lineTotal,
                            fromApiCurrency(order.currency),
                          )}
                        </p>
                      </div>

                      {lowStock && (
                        <p className="flex items-center gap-1.5 rounded bg-destructive/10 px-2 py-1 text-xs font-medium text-destructive">
                          <AlertTriangleIcon
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            Không đủ tồn kho (cần {item.quantity}, còn{" "}
                            {item.stock})
                          </span>
                        </p>
                      )}

                      {showSerials && (
                        <div className="space-y-1.5 rounded-md border border-border bg-muted/30 p-2.5 text-xs">
                          <p className="font-medium text-muted-foreground">
                            Số serial đã gán ({item.serialNumbers.length}/
                            {item.quantity})
                          </p>
                          {item.serialNumbers.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {item.serialNumbers.map((serial) => (
                                <span
                                  key={serial}
                                  className="rounded bg-background px-1.5 py-0.5 font-mono"
                                >
                                  {serial}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-muted-foreground">
                              Chưa gán số serial nào.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Sản phẩm</TableHead>
                      <TableHead className="text-right">Đơn giá</TableHead>
                      <TableHead className="text-right">SL</TableHead>
                      <TableHead className="text-right">Thành tiền</TableHead>
                      <TableHead className="text-right">Tồn kho</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {order.items.map((item) => {
                      const lowStock =
                        order.status === "new" && item.stock < item.quantity;
                      const showSerials =
                        item.tracksSerials || item.serialNumbers.length > 0;
                      return (
                        <TableRow key={item.id}>
                          <TableCell className="min-w-52 whitespace-normal">
                            <div className="flex items-start gap-3">
                              {item.imageUrl ? (
                                <Image
                                  src={item.imageUrl}
                                  alt=""
                                  width={48}
                                  height={48}
                                  className="size-12 shrink-0 rounded-md bg-muted object-contain"
                                />
                              ) : (
                                <div
                                  className="size-12 shrink-0 rounded-md bg-muted"
                                  aria-hidden="true"
                                />
                              )}
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-medium break-words">
                                    {item.name}
                                  </span>
                                  {item.tracksSerials && (
                                    <Badge variant="outline">Serial</Badge>
                                  )}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {item.sku}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {formatOrderItemWarranty(item.warrantyMonths)}
                                </div>
                                {lowStock && (
                                  <div className="flex items-center gap-1 text-xs font-medium text-destructive">
                                    <AlertTriangleIcon
                                      className="size-3.5 shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span>Không đủ tồn kho</span>
                                  </div>
                                )}
                                {showSerials && (
                                  <div className="space-y-1 pt-1">
                                    <p className="text-xs text-muted-foreground">
                                      Đã gán {item.serialNumbers.length}/
                                      {item.quantity} serial
                                    </p>
                                    {item.serialNumbers.length > 0 && (
                                      <div className="flex flex-wrap gap-1">
                                        {item.serialNumbers.map((serial) => (
                                          <span
                                            key={serial}
                                            className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs"
                                          >
                                            {serial}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {item.discountPercent > 0 && (
                              <div className="flex items-center justify-end gap-1">
                                <span className="text-xs text-muted-foreground line-through">
                                  {formatPrice(
                                    item.originalUnitPrice,
                                    fromApiCurrency(order.currency),
                                  )}
                                </span>
                                <Badge variant="destructive">
                                  -{item.discountPercent}%
                                </Badge>
                              </div>
                            )}
                            <div>
                              {formatPrice(
                                item.unitPrice,
                                fromApiCurrency(order.currency),
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {item.quantity}
                          </TableCell>
                          <TableCell className="text-right font-medium tabular-nums">
                            <div>
                              {formatPrice(
                                item.lineTotal,
                                fromApiCurrency(order.currency),
                              )}
                            </div>
                            {item.codeDiscount > 0 && (
                              <div className="text-xs font-normal text-destructive">
                                Mã giảm giá: −
                                {formatPrice(
                                  item.codeDiscount,
                                  fromApiCurrency(order.currency),
                                )}
                              </div>
                            )}
                          </TableCell>
                          <TableCell
                            className={cn(
                              "text-right tabular-nums",
                              lowStock
                                ? "font-semibold text-destructive"
                                : "text-muted-foreground",
                            )}
                          >
                            {item.stock}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              <div className="space-y-2 border-t border-border pt-4 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Tiền hàng</span>
                  <span className="tabular-nums">
                    {formatPrice(
                      order.itemsTotal,
                      fromApiCurrency(order.currency),
                    )}
                  </span>
                </div>
                {order.discountCode && (
                  <div className="flex items-center justify-between gap-4 text-destructive">
                    <span>Mã giảm giá ({order.discountCode})</span>
                    <span className="font-medium tabular-nums">
                      −
                      {formatPrice(
                        order.discountAmount,
                        fromApiCurrency(order.currency),
                      )}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Phí vận chuyển</span>
                  <span className="tabular-nums">
                    {order.shippingFee !== null ? (
                      formatPrice(
                        order.shippingFee,
                        fromApiCurrency(order.currency),
                      )
                    ) : (
                      <span className="text-muted-foreground">Chưa có</span>
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-border pt-2 text-base font-semibold">
                  <span>Tổng cộng</span>
                  <span className="tabular-nums">
                    {formatPrice(order.total, fromApiCurrency(order.currency))}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 pt-1">
                  <span className="text-muted-foreground">
                    Phương thức thanh toán
                  </span>
                  <span className="text-right">
                    {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Đã thanh toán</span>
                  <span className="tabular-nums">
                    {formatPrice(
                      order.paidAmount,
                      fromApiCurrency(order.currency),
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 font-semibold">
                  <span>Còn phải thu</span>
                  <span className="tabular-nums">
                    {formatPrice(
                      order.amountDue,
                      fromApiCurrency(order.currency),
                    )}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {serialsSection}

          <Card>
            <CardHeader>
              <CardTitle>Lịch sử xử lý</CardTitle>
            </CardHeader>
            <CardContent>
              {order.history.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Chưa có lịch sử xử lý.
                </p>
              ) : (
                <ol className="space-y-4 border-l border-border pl-4">
                  {order.history.map((entry, index) => {
                    const formatted = formatOrderHistoryEntry(
                      entry,
                      fromApiCurrency(order.currency),
                    );
                    return (
                      <li
                        key={`${entry.at}-${entry.kind}-${index}`}
                        className="relative space-y-1 text-sm"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute top-1.5 -left-[1.3125rem] size-2.5 rounded-full border-2 border-background bg-primary"
                        />
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                          <span className="font-medium break-all">
                            {formatted.who}
                          </span>
                          <time
                            dateTime={entry.at}
                            className="text-xs text-muted-foreground tabular-nums"
                          >
                            {formatted.when}
                          </time>
                        </div>
                        <p className="break-words">{formatted.summary}</p>
                        {formatted.note && (
                          <p className="break-words whitespace-pre-wrap text-muted-foreground">
                            {formatted.note}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0">
          <OrderActions order={order} />
        </div>
      </div>
    </div>
  );
}
