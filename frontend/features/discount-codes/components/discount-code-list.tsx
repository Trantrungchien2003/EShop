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
import { VisibilitySwitch } from "@/components/visibility-switch";
import { formatPrice } from "@/lib/format-price";
import { cn } from "@/lib/utils";
import { formatVietnamTime } from "@/lib/vietnam-time";

import {
  DISCOUNT_CODES_PATH,
  toQueryString,
  type DiscountCodeFilters,
  type DiscountCodeStatusFilter,
} from "../discount-code-filters";
import type { DiscountCodePage, DiscountCodeSummary } from "../types";
import { DiscountCodeDeleteButton } from "./discount-code-delete-button";
import {
  DISCOUNT_CODE_STATUS_LABELS,
  DiscountCodeStatusBadge,
} from "./discount-code-status-badge";

type DiscountCodeListProps = {
  data: DiscountCodePage;
  filters: DiscountCodeFilters;
};

const STATUS_TABS: { status: DiscountCodeStatusFilter; label: string }[] = [
  { status: "", label: "Tất cả" },
  { status: "running", label: DISCOUNT_CODE_STATUS_LABELS.running },
  { status: "upcoming", label: DISCOUNT_CODE_STATUS_LABELS.upcoming },
  { status: "ended", label: DISCOUNT_CODE_STATUS_LABELS.ended },
  { status: "inactive", label: DISCOUNT_CODE_STATUS_LABELS.inactive },
  { status: "usedUp", label: DISCOUNT_CODE_STATUS_LABELS.usedUp },
];

function renderReduction(item: DiscountCodeSummary) {
  if (item.kind === "percent") {
    return (
      <div className="space-y-1">
        <div className="text-xs text-muted-foreground">Phần trăm</div>
        {item.percent !== null ? (
          <Badge variant="destructive">-{item.percent}%</Badge>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-0.5">
      <div className="text-xs text-muted-foreground">Số tiền</div>
      {item.amountVnd !== null && (
        <div className="font-medium tabular-nums">
          {formatPrice(item.amountVnd, "VND")}
        </div>
      )}
      {item.amountUsd !== null && (
        <div className="text-xs font-medium text-muted-foreground tabular-nums">
          {formatPrice(item.amountUsd, "USD")}
        </div>
      )}
      {item.amountVnd === null && item.amountUsd === null && (
        <span className="text-muted-foreground">—</span>
      )}
    </div>
  );
}

function renderMinimumOrder(item: DiscountCodeSummary) {
  const hasVnd = item.minOrderVnd !== null && item.minOrderVnd > 0;
  const hasUsd = item.minOrderUsd !== null && item.minOrderUsd > 0;

  if (!hasVnd && !hasUsd) {
    return <span className="text-muted-foreground">—</span>;
  }

  return (
    <div className="space-y-0.5 tabular-nums">
      {hasVnd && item.minOrderVnd !== null && (
        <div>{formatPrice(item.minOrderVnd, "VND")}</div>
      )}
      {hasUsd && item.minOrderUsd !== null && (
        <div className="text-xs text-muted-foreground">
          {formatPrice(item.minOrderUsd, "USD")}
        </div>
      )}
    </div>
  );
}

export function DiscountCodeList({ data, filters }: DiscountCodeListProps) {
  const pageCount =
    data.pageSize > 0 ? Math.ceil(data.total / data.pageSize) : 0;
  const hasFilters = Boolean(filters.search || filters.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-2xl font-semibold">Mã giảm giá</h1>
        <Link
          href={`${DISCOUNT_CODES_PATH}/new`}
          className={cn(buttonVariants(), "min-h-11 sm:min-h-9")}
        >
          Tạo mã giảm giá
        </Link>
      </div>

      <nav
        aria-label="Lọc theo trạng thái mã giảm giá"
        className="flex flex-wrap items-center gap-1 border-b border-border pb-2"
      >
        {STATUS_TABS.map((tab) => {
          const isActive = filters.status === tab.status;
          const href = `${DISCOUNT_CODES_PATH}${toQueryString({
            search: filters.search,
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
                "min-h-11 sm:min-h-8",
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      <Form
        key={toQueryString(filters)}
        action={DISCOUNT_CODES_PATH}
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
          placeholder="Tìm theo mã giảm giá"
          aria-label="Tìm theo mã giảm giá"
          className="h-11 min-w-48 flex-1 sm:h-9 sm:max-w-xs"
        />
        <Button type="submit" className="min-h-11 sm:min-h-9">
          Tìm
        </Button>
        {filters.search && (
          <Link
            href={`${DISCOUNT_CODES_PATH}${toQueryString({
              search: "",
              status: filters.status,
              page: 1,
            })}`}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "min-h-11 sm:min-h-9",
            )}
          >
            Xóa tìm kiếm
          </Link>
        )}
      </Form>

      <p className="text-sm text-muted-foreground">{data.total} mã giảm giá</p>

      {data.items.length === 0 ? (
        <p className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          {hasFilters
            ? "Không tìm thấy mã giảm giá phù hợp."
            : "Chưa có mã giảm giá nào."}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mã</TableHead>
              <TableHead>Loại và mức giảm</TableHead>
              <TableHead>Đơn tối thiểu</TableHead>
              <TableHead>Thời gian</TableHead>
              <TableHead>Đã dùng / Tối đa</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">Thao tác</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-mono font-semibold">
                  {item.code}
                </TableCell>
                <TableCell>{renderReduction(item)}</TableCell>
                <TableCell>{renderMinimumOrder(item)}</TableCell>
                <TableCell className="whitespace-nowrap">
                  <div className="text-xs text-muted-foreground">
                    Từ {formatVietnamTime(item.startAt)}
                  </div>
                  <div className="text-xs">
                    Đến {formatVietnamTime(item.endAt)}
                  </div>
                </TableCell>
                <TableCell className="tabular-nums">
                  {item.usedCount} /{" "}
                  {item.maxUses !== null ? item.maxUses : "Không giới hạn"}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <VisibilitySwitch
                      path={`/api/admin/discount-codes/${item.id}`}
                      label={`Bật mã giảm giá ${item.code}`}
                      isActive={item.isActive}
                      showText={false}
                    />
                    <DiscountCodeStatusBadge status={item.status} />
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Link
                      href={`${DISCOUNT_CODES_PATH}/${item.id}`}
                      aria-label={`Sửa mã giảm giá ${item.code}`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "min-h-11 sm:min-h-8",
                      )}
                    >
                      Sửa
                    </Link>
                    <DiscountCodeDeleteButton
                      id={item.id}
                      code={item.code}
                      usedCount={item.usedCount}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Pagination
        page={data.page}
        pageCount={pageCount}
        getHref={(page) =>
          `${DISCOUNT_CODES_PATH}${toQueryString({ ...filters, page })}`
        }
      />
    </div>
  );
}
