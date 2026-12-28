import Image from "next/image";
import Link from "next/link";

import { Pagination } from "@/components/pagination";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { VisibilitySwitch } from "@/components/visibility-switch";
import { cn } from "@/lib/utils";
import { formatVietnamTime } from "@/lib/vietnam-time";

import {
  BANNERS_PATH,
  toQueryString,
  type BannerFilters,
  type BannerStatusFilter,
} from "../banner-filters";
import type { BannerPage } from "../types";
import { BannerDeleteButton } from "./banner-delete-button";
import { BANNER_STATUS_LABELS, BannerStatusBadge } from "./banner-status-badge";

type BannerListProps = {
  data: BannerPage;
  filters: BannerFilters;
};

const STATUS_TABS: { status: BannerStatusFilter; label: string }[] = [
  { status: "", label: "Tất cả" },
  { status: "running", label: BANNER_STATUS_LABELS.running },
  { status: "upcoming", label: BANNER_STATUS_LABELS.upcoming },
  { status: "ended", label: BANNER_STATUS_LABELS.ended },
  { status: "off", label: BANNER_STATUS_LABELS.off },
];

export function BannerList({ data, filters }: BannerListProps) {
  const pageCount =
    data.pageSize > 0 ? Math.ceil(data.totalCount / data.pageSize) : 0;
  const hasFilters = Boolean(filters.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-2xl font-semibold">Banner</h1>
        <Link
          href={`${BANNERS_PATH}/new`}
          className={cn(buttonVariants(), "min-h-11 sm:min-h-9")}
        >
          Tạo banner
        </Link>
      </div>

      <nav
        aria-label="Lọc theo trạng thái banner"
        className="flex flex-wrap items-center gap-1 border-b border-border pb-2"
      >
        {STATUS_TABS.map((tab) => {
          const isActive = filters.status === tab.status;
          const href = `${BANNERS_PATH}${toQueryString({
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

      <p className="text-sm text-muted-foreground">{data.totalCount} banner</p>

      {data.items.length === 0 ? (
        <p className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          {hasFilters
            ? "Không tìm thấy banner phù hợp."
            : "Chưa có banner nào."}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ảnh</TableHead>
              <TableHead>Tiêu đề</TableHead>
              <TableHead>Thời gian</TableHead>
              <TableHead>Thứ tự</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">Thao tác</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  {item.imageUrl ? (
                    <Image
                      unoptimized
                      src={item.imageUrl}
                      width={112}
                      height={42}
                      alt=""
                      className="h-11 w-28 rounded object-cover"
                    />
                  ) : (
                    "Chưa có ảnh"
                  )}
                </TableCell>
                <TableCell className="max-w-xs font-semibold wrap-anywhere whitespace-normal">
                  {item.viTitle}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <div className="text-xs text-muted-foreground">
                    Từ {formatVietnamTime(item.startAt)}
                  </div>
                  <div className="text-xs">
                    Đến {formatVietnamTime(item.endAt)}
                  </div>
                </TableCell>
                <TableCell className="tabular-nums">{item.sortOrder}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <VisibilitySwitch
                      path={`/api/admin/banners/${item.id}`}
                      label={`Bật banner ${item.viTitle}`}
                      isActive={item.isActive}
                      showText={false}
                    />
                    <BannerStatusBadge status={item.status} />
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Link
                      href={`${BANNERS_PATH}/${item.id}`}
                      aria-label={`Sửa banner ${item.viTitle}`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "min-h-11 sm:min-h-8",
                      )}
                    >
                      Sửa
                    </Link>
                    <BannerDeleteButton id={item.id} title={item.viTitle} />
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
          `${BANNERS_PATH}${toQueryString({ ...filters, page })}`
        }
      />
    </div>
  );
}
