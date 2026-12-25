import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buildMailtoHref, buildTelHref } from "@/lib/store/contact-links";
import { cn } from "@/lib/utils";
import { formatVietnamDate, formatVietnamTime } from "@/lib/vietnam-time";

import { REPAIRS_PATH } from "../repair-filters";
import { formatRepairActor, getRepairLanguageLabel } from "../repair-labels";
import type { AdminRepairDetail } from "../types";
import { RepairActions } from "./repair-actions";
import { RepairStatusBadge, RepairWarrantyBadge } from "./repair-status-badge";

type RepairDetailViewProps = {
  repair: AdminRepairDetail;
  canViewChat: boolean;
};

export function RepairDetailView({
  repair,
  canViewChat,
}: RepairDetailViewProps) {
  const telHref = buildTelHref(repair.phone);
  const mailtoHref = buildMailtoHref(repair.email);

  return (
    <div className="min-w-0 space-y-6">
      <div className="space-y-3">
        <Link
          href={REPAIRS_PATH}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "-ml-2 min-h-11 gap-1.5 sm:min-h-8",
          )}
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          Danh sách phiếu sửa chữa
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading font-mono text-2xl font-semibold break-all">
                {repair.code}
              </h1>
              <RepairStatusBadge status={repair.status} />
            </div>
            <p className="text-sm text-muted-foreground">
              Tạo lúc {formatVietnamTime(repair.createdAt)} · Cập nhật{" "}
              {formatVietnamTime(repair.updatedAt)} · Ngôn ngữ:{" "}
              {getRepairLanguageLabel(repair.language)}
            </p>
            {canViewChat && repair.chatNumber !== null && (
              <Link
                href={`/admin/chats/${repair.chatNumber}`}
                className="inline-flex min-h-11 items-center text-sm font-medium text-primary-text underline-offset-4 hover:underline sm:min-h-0"
              >
                Xem cuộc trò chuyện #{repair.chatNumber}
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Thông tin khách hàng và thiết bị</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div className="min-w-0">
                  <dt className="text-muted-foreground">Khách hàng</dt>
                  <dd className="mt-0.5 font-medium break-words">
                    {repair.customerName}
                  </dd>
                </div>

                <div className="min-w-0">
                  <dt className="text-muted-foreground">Số điện thoại</dt>
                  <dd className="mt-0.5 font-medium tabular-nums">
                    {telHref ? (
                      <a
                        href={telHref}
                        className="inline-flex min-h-11 items-center text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
                      >
                        {repair.phone}
                      </a>
                    ) : (
                      repair.phone
                    )}
                  </dd>
                </div>

                <div className="min-w-0 sm:col-span-2">
                  <dt className="text-muted-foreground">Email</dt>
                  <dd className="mt-0.5 break-all">
                    {mailtoHref && repair.email ? (
                      <a
                        href={mailtoHref}
                        className="inline-flex min-h-11 items-center text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
                      >
                        {repair.email}
                      </a>
                    ) : (
                      <span className="text-muted-foreground">Không có</span>
                    )}
                  </dd>
                </div>

                <div className="min-w-0 border-t border-border pt-3 sm:col-span-2">
                  <dt className="text-muted-foreground">Số serial</dt>
                  <dd className="mt-0.5 font-mono font-medium break-all">
                    {repair.serialNumber || (
                      <span className="font-sans font-normal text-muted-foreground">
                        Không có
                      </span>
                    )}
                  </dd>
                </div>

                {repair.product && (
                  <div className="min-w-0 sm:col-span-2">
                    <dt className="text-muted-foreground">
                      Sản phẩm trong cửa hàng
                    </dt>
                    <dd className="mt-0.5 space-y-0.5">
                      <p className="font-medium break-words">
                        {repair.product.name}
                      </p>
                      <p className="font-mono text-xs text-muted-foreground">
                        SKU: {repair.product.sku}
                      </p>
                    </dd>
                  </div>
                )}

                {repair.productText && (
                  <div className="min-w-0 sm:col-span-2">
                    <dt className="text-muted-foreground">
                      Mô tả sản phẩm của khách
                    </dt>
                    <dd className="mt-0.5 break-words">{repair.productText}</dd>
                  </div>
                )}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Bảo hành</CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              {repair.warranty ? (
                <div className="space-y-3">
                  <div>
                    <RepairWarrantyBadge
                      isUnderWarranty={repair.warranty.isCovered}
                    />
                  </div>
                  <dl className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <dt className="text-muted-foreground">Từ ngày</dt>
                      <dd className="mt-0.5 font-medium tabular-nums">
                        {formatVietnamDate(repair.warranty.startDate)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Đến ngày</dt>
                      <dd className="mt-0.5 font-medium tabular-nums">
                        {formatVietnamDate(repair.warranty.endDate)}
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <p className="text-muted-foreground">
                  Không có thông tin bảo hành
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Mô tả lỗi</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="rounded-md border border-border bg-muted/30 p-3 text-sm break-words whitespace-pre-wrap">
                {repair.problem}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Lịch sử xử lý</CardTitle>
            </CardHeader>
            <CardContent>
              {repair.history.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Chưa có lịch sử xử lý.
                </p>
              ) : (
                <ol className="space-y-4 border-l border-border pl-4">
                  {repair.history.map((entry, index) => (
                    <li
                      key={`${entry.createdAt}-${entry.status}-${index}`}
                      className="relative space-y-1.5 text-sm"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 -left-[1.3125rem] size-2.5 rounded-full border-2 border-background bg-primary"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <RepairStatusBadge status={entry.status} />
                          <span className="font-medium break-all">
                            {formatRepairActor(entry.userEmail)}
                          </span>
                        </div>
                        <time
                          dateTime={entry.createdAt}
                          className="text-xs text-muted-foreground tabular-nums"
                        >
                          {formatVietnamTime(entry.createdAt)}
                        </time>
                      </div>
                      {entry.note && (
                        <p className="break-words whitespace-pre-wrap text-muted-foreground">
                          {entry.note}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0">
          <RepairActions repair={repair} />
        </div>
      </div>
    </div>
  );
}
