import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";

import { Pagination } from "@/components/pagination";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatVietnamTime } from "@/lib/vietnam-time";

import { STOCK_PATH, toMovementsQueryString } from "../stock-filters";
import {
  formatMovementActor,
  formatQuantityDelta,
  getMovementKindLabel,
  getRemovalReasonLabel,
} from "../stock-labels";
import type { StockMovementsPage } from "../types";
import { LowStockLevelForm } from "./low-stock-level-form";
import { MovementSerialsCell } from "./movement-serials-cell";
import { StockMovementForms } from "./stock-movement-forms";

type StockDetailViewProps = {
  data: StockMovementsPage;
};

export function StockDetailView({ data }: StockDetailViewProps) {
  const { product, inStockSerials, items, total, page, pageSize } = data;
  const pageCount = pageSize > 0 ? Math.ceil(total / pageSize) : 0;
  const showSerialsColumn =
    product.tracksSerials ||
    items.some((movement) => movement.serialNumbers.length > 0);

  return (
    <div className="min-w-0 space-y-6">
      <div className="space-y-3">
        <Link
          href={STOCK_PATH}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "-ml-2 min-h-11 gap-1.5 sm:min-h-8",
          )}
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          Danh sách kho hàng
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-2xl font-semibold break-words">
                {product.name}
              </h1>
              {product.tracksSerials && <Badge variant="outline">Serial</Badge>}
            </div>
            <p className="text-sm text-muted-foreground">
              SKU:{" "}
              <span className="font-mono font-medium text-foreground">
                {product.sku}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="rounded-lg border border-border bg-muted/30 px-4 py-2.5 text-right">
              <p className="text-xs text-muted-foreground">Tồn hiện tại</p>
              <p className="text-2xl font-semibold tabular-nums">
                {product.stock}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 px-4 py-2.5 text-right">
              <p className="text-xs text-muted-foreground">Ngưỡng cảnh báo</p>
              <p className="text-2xl font-semibold tabular-nums">
                {product.lowStockLevel !== null ? product.lowStockLevel : "—"}
              </p>
            </div>
          </div>
        </div>
      </div>

      <StockMovementForms
        productId={product.productId}
        tracksSerials={product.tracksSerials}
        inStockSerials={inStockSerials}
      />

      <LowStockLevelForm
        productId={product.productId}
        initialLowStockLevel={product.lowStockLevel}
      />

      <section className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-heading text-lg font-semibold">
            Lịch sử tồn kho
          </h2>
          <p className="text-sm text-muted-foreground">{total} lượt thay đổi</p>
        </div>

        {items.length === 0 ? (
          <div className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
            Chưa có lịch sử biến động tồn kho cho sản phẩm này. Hãy dùng biểu
            mẫu Nhập kho hoặc Xuất kho ở trên để ghi nhận thay đổi.
          </div>
        ) : (
          <Table scrollLabel="Bảng lịch sử tồn kho">
            <TableHeader>
              <TableRow>
                <TableHead>Thời gian</TableHead>
                <TableHead>Loại</TableHead>
                <TableHead className="text-right">Số lượng</TableHead>
                <TableHead className="text-right">Tồn sau</TableHead>
                {showSerialsColumn && <TableHead>Số serial</TableHead>}
                <TableHead>Lý do</TableHead>
                <TableHead>Ghi chú</TableHead>
                <TableHead>Mã đơn</TableHead>
                <TableHead>Người làm</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((movement) => (
                <TableRow key={movement.id}>
                  <TableCell className="text-muted-foreground tabular-nums">
                    {formatVietnamTime(movement.createdAt)}
                  </TableCell>
                  <TableCell className="font-medium">
                    {getMovementKindLabel(movement.kind)}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {formatQuantityDelta(movement.quantity)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {movement.stockAfter}
                  </TableCell>
                  {showSerialsColumn && (
                    <TableCell className="max-w-xs min-w-44 whitespace-normal">
                      <MovementSerialsCell
                        serialNumbers={movement.serialNumbers}
                      />
                    </TableCell>
                  )}
                  <TableCell className="text-muted-foreground">
                    {getRemovalReasonLabel(movement.reason)}
                  </TableCell>
                  <TableCell className="max-w-xs min-w-44 break-words whitespace-normal">
                    {movement.note || "—"}
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {movement.orderCode || "—"}
                  </TableCell>
                  <TableCell className="break-all text-muted-foreground">
                    {formatMovementActor(movement.userEmail)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <Pagination
          page={page}
          pageCount={pageCount}
          getHref={(nextPage) =>
            `${STOCK_PATH}/${product.productId}${toMovementsQueryString(nextPage)}`
          }
        />
      </section>
    </div>
  );
}
