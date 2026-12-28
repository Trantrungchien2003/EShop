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
import { buildTelHref } from "@/lib/store/contact-links";
import { cn } from "@/lib/utils";
import { formatVietnamTime } from "@/lib/vietnam-time";

import {
  ALL_REPAIR_STATUSES,
  REPAIRS_PATH,
  toRepairQueryString,
  type RepairFilters,
} from "../repair-filters";
import { REPAIR_STATUS_LABELS } from "../repair-labels";
import type { AdminRepairPage } from "../types";
import { RepairStatusBadge, RepairWarrantyBadge } from "./repair-status-badge";

type RepairListProps = {
  repairs: AdminRepairPage;
  filters: RepairFilters;
};

export function RepairList({ repairs, filters }: RepairListProps) {
  const hasFilters = Boolean(filters.search || filters.status);
  const pageCount =
    repairs.pageSize > 0 ? Math.ceil(repairs.total / repairs.pageSize) : 0;

  return (
    <div className="min-w-0 space-y-6">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold">Phiếu sửa chữa</h1>
        <p className="text-sm text-muted-foreground">
          Tiếp nhận, kiểm tra bảo hành và cập nhật tiến độ sửa chữa thiết bị cho
          khách hàng.
        </p>
      </div>

      <Form
        key={toRepairQueryString(filters)}
        action={REPAIRS_PATH}
        className="flex flex-wrap items-center gap-2"
      >
        <Input
          type="search"
          name="search"
          defaultValue={filters.search}
          maxLength={100}
          placeholder="Tìm theo mã phiếu, SĐT, tên khách hoặc serial"
          aria-label="Tìm phiếu sửa chữa"
          className="min-h-11 min-w-0 flex-1 sm:min-h-9 sm:max-w-sm"
        />

        <NativeSelect
          name="status"
          defaultValue={filters.status}
          aria-label="Lọc theo trạng thái"
          className="w-full sm:w-auto [&_select]:min-h-11 sm:[&_select]:min-h-9"
        >
          <NativeSelectOption value="">Tất cả trạng thái</NativeSelectOption>
          {ALL_REPAIR_STATUSES.map((status) => (
            <NativeSelectOption key={status} value={status}>
              {REPAIR_STATUS_LABELS[status]}
            </NativeSelectOption>
          ))}
        </NativeSelect>

        <Button type="submit" className="min-h-11 px-4 sm:min-h-9">
          Tìm
        </Button>

        {hasFilters && (
          <Link
            href={REPAIRS_PATH}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "min-h-11 sm:min-h-9",
            )}
          >
            Xóa bộ lọc
          </Link>
        )}
      </Form>

      <p className="text-sm text-muted-foreground">
        {repairs.total} phiếu sửa chữa
      </p>

      {repairs.items.length === 0 ? (
        <div className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          {hasFilters
            ? "Không tìm thấy phiếu sửa chữa phù hợp với bộ lọc hiện tại."
            : "Chưa có phiếu sửa chữa nào."}
        </div>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {repairs.items.map((item) => {
              const telHref = buildTelHref(item.phone);
              const deviceLabel = item.productName || item.productText || "—";

              return (
                <Card key={item.id} size="sm">
                  <CardContent className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`${REPAIRS_PATH}/${item.id}`}
                          className="font-mono text-sm font-semibold text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                        >
                          {item.code}
                        </Link>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {formatVietnamTime(item.createdAt)}
                        </p>
                      </div>
                      <RepairStatusBadge status={item.status} />
                    </div>

                    <div className="space-y-1 text-sm">
                      <p className="font-medium break-words">
                        {item.customerName}
                      </p>
                      <p>
                        {telHref ? (
                          <a
                            href={telHref}
                            className="inline-flex min-h-11 items-center text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                          >
                            {item.phone}
                          </a>
                        ) : (
                          item.phone
                        )}
                      </p>
                      <p className="break-words text-muted-foreground">
                        {deviceLabel}
                      </p>
                      {item.serialNumber && (
                        <p className="font-mono text-xs break-all text-muted-foreground">
                          S/N: {item.serialNumber}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
                      <div className="text-xs">
                        <RepairWarrantyBadge
                          isUnderWarranty={item.isUnderWarranty}
                        />
                      </div>
                      <Link
                        href={`${REPAIRS_PATH}/${item.id}`}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "min-h-11 px-3",
                        )}
                      >
                        Chi tiết
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã phiếu</TableHead>
                  <TableHead>Khách hàng</TableHead>
                  <TableHead>SĐT</TableHead>
                  <TableHead>Sản phẩm / Mô tả</TableHead>
                  <TableHead>Serial</TableHead>
                  <TableHead>Bảo hành</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Ngày tạo</TableHead>
                  <TableHead className="text-right">
                    <span className="sr-only">Thao tác</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {repairs.items.map((item) => {
                  const telHref = buildTelHref(item.phone);
                  return (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Link
                          href={`${REPAIRS_PATH}/${item.id}`}
                          className="font-mono font-medium text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                        >
                          {item.code}
                        </Link>
                      </TableCell>
                      <TableCell className="max-w-44 min-w-32 font-medium break-words whitespace-normal">
                        {item.customerName}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {telHref ? (
                          <a
                            href={telHref}
                            className="text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                          >
                            {item.phone}
                          </a>
                        ) : (
                          item.phone
                        )}
                      </TableCell>
                      <TableCell className="max-w-xs min-w-44 break-words whitespace-normal">
                        {item.productName && (
                          <div className="font-medium">{item.productName}</div>
                        )}
                        {item.productText && (
                          <div
                            className={
                              item.productName
                                ? "text-xs text-muted-foreground"
                                : undefined
                            }
                          >
                            {item.productText}
                          </div>
                        )}
                        {!item.productName && !item.productText && (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {item.serialNumber || (
                          <span className="font-sans text-muted-foreground">
                            —
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <RepairWarrantyBadge
                          isUnderWarranty={item.isUnderWarranty}
                        />
                      </TableCell>
                      <TableCell>
                        <RepairStatusBadge status={item.status} />
                      </TableCell>
                      <TableCell className="text-muted-foreground tabular-nums">
                        {formatVietnamTime(item.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Link
                          href={`${REPAIRS_PATH}/${item.id}`}
                          aria-label={`Chi tiết phiếu sửa chữa ${item.code}`}
                          className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                          )}
                        >
                          Chi tiết
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <Pagination
        page={repairs.page}
        pageCount={pageCount}
        getHref={(page) =>
          `${REPAIRS_PATH}${toRepairQueryString({ ...filters, page })}`
        }
      />
    </div>
  );
}
