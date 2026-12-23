import Form from "next/form";
import Link from "next/link";

import { Pagination } from "@/components/pagination";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

import {
  STOCK_PATH,
  toStockQueryString,
  type StockFilters,
} from "../stock-filters";
import type { StockPage } from "../types";

type StockListProps = {
  stock: StockPage;
  filters: StockFilters;
};

export function StockList({ stock, filters }: StockListProps) {
  const hasFilters = Boolean(filters.search || filters.lowStock);
  const pageCount =
    stock.pageSize > 0 ? Math.ceil(stock.total / stock.pageSize) : 0;

  return (
    <div className="min-w-0 space-y-6">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold">Kho hàng</h1>
        <p className="text-sm text-muted-foreground">
          Theo dõi tồn kho hiện tại, ngưỡng cảnh báo tồn thấp, thực hiện nhập
          xuất kho và xem lịch sử biến động của từng sản phẩm.
        </p>
      </div>

      <Form
        key={toStockQueryString(filters)}
        action={STOCK_PATH}
        className="flex flex-wrap items-center gap-2 sm:gap-3"
      >
        <Input
          type="search"
          name="search"
          defaultValue={filters.search}
          maxLength={100}
          placeholder="Tìm theo tên hoặc SKU"
          aria-label="Tìm sản phẩm theo tên hoặc SKU"
          className="min-h-11 min-w-0 flex-1 sm:min-h-9 sm:max-w-xs"
        />

        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-input bg-background px-3 text-sm font-medium sm:min-h-9">
          <input
            type="checkbox"
            name="lowStock"
            value="true"
            defaultChecked={filters.lowStock}
            className="size-4 shrink-0 rounded border border-input accent-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          />
          <span>Chỉ hàng sắp hết</span>
        </label>

        <Button type="submit" className="min-h-11 px-4 sm:min-h-9">
          Lọc
        </Button>

        {hasFilters && (
          <Link
            href={STOCK_PATH}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "min-h-11 sm:min-h-9",
            )}
          >
            Xóa bộ lọc
          </Link>
        )}
      </Form>

      <p className="text-sm text-muted-foreground">{stock.total} sản phẩm</p>

      {stock.items.length === 0 ? (
        <div className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          {filters.lowStock && !filters.search
            ? "Hiện không có sản phẩm nào sắp hết hàng."
            : hasFilters
              ? "Không tìm thấy sản phẩm phù hợp. Hãy kiểm tra lại bộ lọc hoặc xóa bộ lọc để xem toàn bộ kho hàng."
              : "Chưa có sản phẩm nào trong kho. Thêm sản phẩm ở mục Sản phẩm để bắt đầu quản lý nhập, xuất và lịch sử tồn kho."}
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>Tên sản phẩm</TableHead>
              <TableHead className="text-right">Tồn kho</TableHead>
              <TableHead className="text-right">Ngưỡng</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">Thao tác</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stock.items.map((item) => (
              <TableRow key={item.productId}>
                <TableCell className="font-mono text-sm">{item.sku}</TableCell>
                <TableCell className="min-w-56 whitespace-normal">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium break-words">{item.name}</span>
                    {item.isLowStock && (
                      <Badge
                        variant="outline"
                        className="border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
                      >
                        Sắp hết
                      </Badge>
                    )}
                    {item.tracksSerials && (
                      <Badge variant="outline">Serial</Badge>
                    )}
                    {!item.isActive && (
                      <Badge variant="secondary">Đang ẩn</Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums">
                  {item.stock}
                </TableCell>
                <TableCell className="text-right text-muted-foreground tabular-nums">
                  {item.lowStockLevel !== null ? item.lowStockLevel : "—"}
                </TableCell>
                <TableCell className="text-right">
                  <Link
                    href={`${STOCK_PATH}/${item.productId}`}
                    aria-label={`Lịch sử tồn kho của ${item.sku}`}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "min-h-11 px-3 sm:min-h-8",
                    )}
                  >
                    Lịch sử
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Pagination
        page={stock.page}
        pageCount={pageCount}
        getHref={(page) =>
          `${STOCK_PATH}${toStockQueryString({ ...filters, page })}`
        }
      />
    </div>
  );
}
