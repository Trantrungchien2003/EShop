import Form from "next/form";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { isValidSerialNumber } from "@/lib/serial-numbers";
import { cn } from "@/lib/utils";
import { formatVietnamDate, formatVietnamTime } from "@/lib/vietnam-time";

import { SERIAL_LOOKUP_PATH } from "../serial-filters";
import { getSerialStatusLabel } from "../serial-messages";
import type { SerialLookupResult, SerialStatus } from "../types";

type SerialLookupViewProps = {
  query: string;
  result: SerialLookupResult | null;
  canOpenOrders: boolean;
};

function getStatusBadgeVariant(
  status: SerialStatus,
): "default" | "secondary" | "outline" {
  switch (status) {
    case "inStock":
      return "default";
    case "sold":
      return "secondary";
    case "removed":
      return "outline";
  }
}

export function SerialLookupView({
  query,
  result,
  canOpenOrders,
}: SerialLookupViewProps) {
  const hasQuery = Boolean(query);
  const isInvalidQuery = hasQuery && !isValidSerialNumber(query);

  return (
    <div className="max-w-3xl min-w-0 space-y-6">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold">Tra cứu serial</h1>
        <p className="text-sm text-muted-foreground">
          Nhập hoặc quét số serial để xem sản phẩm, trạng thái hiện tại, ngày
          nhập kho và đơn hàng liên quan.
        </p>
      </div>

      <Form
        key={query}
        action={SERIAL_LOOKUP_PATH}
        className="flex flex-wrap items-center gap-2"
      >
        <Input
          type="search"
          name="q"
          defaultValue={query}
          placeholder="Nhập số serial…"
          aria-label="Số serial cần tra cứu"
          className="min-h-11 min-w-0 flex-1 font-mono sm:min-h-9 sm:max-w-md"
        />

        <Button type="submit" className="min-h-11 px-4 sm:min-h-9">
          Tra cứu
        </Button>

        {hasQuery && (
          <Link
            href={SERIAL_LOOKUP_PATH}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "min-h-11 sm:min-h-9",
            )}
          >
            Xóa
          </Link>
        )}
      </Form>

      {!hasQuery ? (
        <div className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          Nhập số serial vào ô tìm kiếm ở trên để tra cứu thông tin sản phẩm và
          đơn hàng.
        </div>
      ) : isInvalidQuery ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-8 text-center text-sm text-destructive"
        >
          Số serial không hợp lệ.
        </div>
      ) : !result ? (
        <div
          role="status"
          className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground"
        >
          Không tìm thấy số serial này.
        </div>
      ) : (
        <Card className="min-w-0">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 border-b border-border pb-4">
            <CardTitle className="font-mono text-lg break-all">
              {result.serialNumber}
            </CardTitle>
            <Badge variant={getStatusBadgeVariant(result.status)}>
              {getSerialStatusLabel(result.status)}
            </Badge>
          </CardHeader>
          <CardContent className="pt-4">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="min-w-0">
                <dt className="text-muted-foreground">SKU</dt>
                <dd className="mt-0.5 font-mono font-medium break-all">
                  {result.sku}
                </dd>
              </div>

              <div className="min-w-0">
                <dt className="text-muted-foreground">Trạng thái</dt>
                <dd className="mt-0.5 font-medium">
                  {getSerialStatusLabel(result.status)}
                </dd>
              </div>

              <div className="min-w-0 sm:col-span-2">
                <dt className="text-muted-foreground">Tên sản phẩm</dt>
                <dd className="mt-0.5 font-medium break-words">
                  {result.productName}
                </dd>
              </div>

              <div className="min-w-0">
                <dt className="text-muted-foreground">Ngày nhập kho</dt>
                <dd className="mt-0.5 tabular-nums">
                  {formatVietnamTime(result.receivedAt)}
                </dd>
              </div>

              <div className="min-w-0">
                <dt className="text-muted-foreground">Mã đơn hàng</dt>
                <dd className="mt-0.5">
                  {result.orderCode ? (
                    canOpenOrders && result.orderId !== null ? (
                      <Link
                        href={`/admin/orders/${result.orderId}`}
                        className="inline-flex min-h-11 items-center font-mono font-medium text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
                      >
                        {result.orderCode}
                      </Link>
                    ) : (
                      <span className="font-mono font-medium">
                        {result.orderCode}
                      </span>
                    )
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </dd>
              </div>
            </dl>

            <div className="mt-4 space-y-3 border-t border-border pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">Bảo hành</h2>
                {result.warranty && (
                  <Badge
                    variant={
                      result.warranty.isCovered ? "default" : "secondary"
                    }
                  >
                    {result.warranty.isCovered
                      ? "Còn bảo hành"
                      : "Hết bảo hành"}
                  </Badge>
                )}
              </div>

              {result.warranty ? (
                <dl className="grid gap-4 text-sm sm:grid-cols-2">
                  <div className="min-w-0">
                    <dt className="text-muted-foreground">Từ ngày</dt>
                    <dd className="mt-0.5 tabular-nums">
                      {formatVietnamDate(result.warranty.startDate)}
                    </dd>
                  </div>

                  <div className="min-w-0">
                    <dt className="text-muted-foreground">Đến ngày</dt>
                    <dd className="mt-0.5 tabular-nums">
                      {formatVietnamDate(result.warranty.endDate)}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Chưa có bảo hành (đơn chưa hoàn thành hoặc sản phẩm không có
                  bảo hành).
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
