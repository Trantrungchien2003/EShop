import Form from "next/form";
import Image from "next/image";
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
import { formatPrice } from "@/lib/format-price";
import { cn } from "@/lib/utils";
import { formatVietnamTime } from "@/lib/vietnam-time";

import {
  DEFAULT_DISCOUNT_STATUS,
  DISCOUNTS_PATH,
  toQueryString,
  type DiscountFilters,
} from "../discount-filters";
import type { DiscountPage, DiscountStatus } from "../types";
import { DiscountActions } from "./discount-actions";

type DiscountListProps = {
  discounts: DiscountPage;
  filters: DiscountFilters;
};

const STATUS_TABS: { status: DiscountStatus; label: string }[] = [
  { status: "running", label: "Đang chạy" },
  { status: "upcoming", label: "Sắp chạy" },
  { status: "ended", label: "Đã kết thúc" },
];

const EMPTY_MESSAGES: Record<DiscountStatus, string> = {
  running: "Hiện chưa có khuyến mãi nào đang chạy.",
  upcoming: "Chưa có khuyến mãi nào sắp chạy.",
  ended: "Chưa có khuyến mãi nào đã kết thúc.",
};

export function DiscountList({ discounts, filters }: DiscountListProps) {
  const pageCount =
    discounts.pageSize > 0
      ? Math.ceil(discounts.totalCount / discounts.pageSize)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-2xl font-semibold">Khuyến mãi</h1>
        <Link href={`${DISCOUNTS_PATH}/new`} className={cn(buttonVariants())}>
          Tạo khuyến mãi
        </Link>
      </div>

      <nav
        aria-label="Trạng thái khuyến mãi"
        className="flex flex-wrap items-center gap-1 border-b border-border pb-2"
      >
        {STATUS_TABS.map((tab) => {
          const isActive = filters.status === tab.status;
          const href = `${DISCOUNTS_PATH}${toQueryString({
            status: tab.status,
            search: filters.search,
            page: 1,
          })}`;
          return (
            <Link
              key={tab.status}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                buttonVariants({
                  variant: isActive ? "default" : "ghost",
                  size: "sm",
                }),
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      <Form
        key={toQueryString(filters)}
        action={DISCOUNTS_PATH}
        className="flex flex-wrap items-center gap-2"
      >
        {filters.status !== DEFAULT_DISCOUNT_STATUS && (
          <input type="hidden" name="status" value={filters.status} />
        )}
        <Input
          type="search"
          name="search"
          defaultValue={filters.search}
          maxLength={100}
          placeholder="Tìm theo tên sản phẩm hoặc SKU"
          aria-label="Tìm khuyến mãi"
          className="min-w-48 flex-1 sm:max-w-xs"
        />
        <Button type="submit">Tìm</Button>
        {filters.search && (
          <Link
            href={`${DISCOUNTS_PATH}${toQueryString({
              status: filters.status,
              search: "",
              page: 1,
            })}`}
            className={cn(buttonVariants({ variant: "ghost" }))}
          >
            Xóa tìm kiếm
          </Link>
        )}
      </Form>

      <p className="text-sm text-muted-foreground">
        {discounts.totalCount} đợt giảm giá
      </p>

      {discounts.items.length === 0 ? (
        <p className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          {filters.search
            ? "Không tìm thấy khuyến mãi phù hợp."
            : EMPTY_MESSAGES[filters.status]}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sản phẩm</TableHead>
              <TableHead>Giảm</TableHead>
              <TableHead>Giá VND</TableHead>
              <TableHead>Giá USD</TableHead>
              <TableHead>Bắt đầu</TableHead>
              <TableHead>Kết thúc</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">Thao tác</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {discounts.items.map((discount) => (
              <TableRow key={discount.id}>
                <TableCell className="min-w-52 whitespace-normal">
                  <div className="flex items-center gap-3">
                    {discount.imageUrl ? (
                      <Image
                        src={discount.imageUrl}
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
                    <div className="min-w-0">
                      <div className="font-medium">{discount.productName}</div>
                      <div className="text-xs text-muted-foreground">
                        {discount.sku}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="destructive">-{discount.percent}%</Badge>
                </TableCell>
                <TableCell>
                  {discount.priceVnd !== null &&
                  discount.salePriceVnd !== null ? (
                    <>
                      <div className="text-xs text-muted-foreground line-through">
                        {formatPrice(discount.priceVnd, "VND")}
                      </div>
                      <div className="font-medium">
                        {formatPrice(discount.salePriceVnd, "VND")}
                      </div>
                    </>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell>
                  {discount.priceUsd !== null &&
                  discount.salePriceUsd !== null ? (
                    <>
                      <div className="text-xs text-muted-foreground line-through">
                        {formatPrice(discount.priceUsd, "USD")}
                      </div>
                      <div className="font-medium">
                        {formatPrice(discount.salePriceUsd, "USD")}
                      </div>
                    </>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell>{formatVietnamTime(discount.startAt)}</TableCell>
                <TableCell>{formatVietnamTime(discount.endAt)}</TableCell>
                <TableCell className="text-right">
                  <DiscountActions
                    id={discount.id}
                    sku={discount.sku}
                    status={discount.status}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Pagination
        page={discounts.page}
        pageCount={pageCount}
        getHref={(page) =>
          `${DISCOUNTS_PATH}${toQueryString({ ...filters, page })}`
        }
      />
    </div>
  );
}
