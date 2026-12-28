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
import { cn } from "@/lib/utils";
import { formatVietnamTime } from "@/lib/vietnam-time";

import { getCountryNameVi } from "../countries";
import {
  LEADS_PATH,
  toLeadQueryString,
  type LeadFilters,
} from "../lead-filters";
import {
  buildContactLinks,
  getLeadSourceLabel,
  getTotalLeadCount,
  LEAD_STATUS_LABELS,
} from "../lead-labels";
import type { LeadAssignee, LeadCounts, LeadPage, LeadStatus } from "../types";
import { LeadStatusBadge } from "./lead-status-badge";

type LeadListProps = {
  leads: LeadPage;
  counts: LeadCounts;
  assignees: LeadAssignee[];
  filters: LeadFilters;
};

type StatusTab = {
  status: "" | LeadStatus;
  label: string;
  count: number;
};

export function LeadList({ leads, counts, assignees, filters }: LeadListProps) {
  const pageCount =
    leads.pageSize > 0 ? Math.ceil(leads.totalCount / leads.pageSize) : 0;

  const statusTabs: StatusTab[] = [
    { status: "new", label: LEAD_STATUS_LABELS.new, count: counts.new },
    {
      status: "contacted",
      label: LEAD_STATUS_LABELS.contacted,
      count: counts.contacted,
    },
    {
      status: "converted",
      label: LEAD_STATUS_LABELS.converted,
      count: counts.converted,
    },
    {
      status: "closed",
      label: LEAD_STATUS_LABELS.closed,
      count: counts.closed,
    },
    { status: "", label: "Tất cả", count: getTotalLeadCount(counts) },
  ];

  const hasFilters = Boolean(filters.search || filters.assignedToId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-2xl font-semibold">Yêu cầu báo giá</h1>
      </div>

      <nav
        aria-label="Trạng thái yêu cầu báo giá"
        className="flex flex-wrap items-center gap-1.5 border-b border-border pb-3"
      >
        {statusTabs.map((tab) => {
          const isActive = filters.status === tab.status;
          const href = `${LEADS_PATH}${toLeadQueryString({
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
                    ? "bg-black/25 text-primary-foreground"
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
        key={toLeadQueryString(filters)}
        action={LEADS_PATH}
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
          placeholder="Tìm theo tên, SĐT, email hoặc sản phẩm"
          aria-label="Tìm yêu cầu báo giá"
          className="min-h-10 min-w-44 flex-1 sm:min-h-8 sm:max-w-xs"
        />
        <NativeSelect
          name="assignedToId"
          defaultValue={filters.assignedToId}
          aria-label="Lọc theo người phụ trách"
          className="w-full sm:w-auto [&_select]:min-h-10 sm:[&_select]:min-h-8"
        >
          <NativeSelectOption value="">Tất cả nhân viên</NativeSelectOption>
          {assignees.map((assignee) => (
            <NativeSelectOption key={assignee.id} value={String(assignee.id)}>
              {assignee.email}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button type="submit" className="min-h-10 px-4 sm:min-h-8">
          Tìm
        </Button>
        {hasFilters && (
          <Link
            href={`${LEADS_PATH}${toLeadQueryString({
              status: filters.status,
              assignedToId: "",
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
        {leads.totalCount} yêu cầu
      </p>

      {leads.items.length === 0 ? (
        <p className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          {hasFilters || filters.status
            ? "Không tìm thấy yêu cầu phù hợp."
            : "Chưa có yêu cầu báo giá nào."}
        </p>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {leads.items.map((lead) => {
              const links = buildContactLinks(lead.phone, lead.email);
              return (
                <Card key={lead.id} size="sm">
                  <CardContent className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`${LEADS_PATH}/${lead.id}`}
                          className="font-semibold text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                        >
                          {lead.name}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {formatVietnamTime(lead.createdAt)} ·{" "}
                          {getLeadSourceLabel(lead.source)}
                        </p>
                      </div>
                      <LeadStatusBadge status={lead.status} />
                    </div>

                    <div className="space-y-1 text-sm">
                      {links.telHref && (
                        <p>
                          <a
                            href={links.telHref}
                            className="inline-flex min-h-10 items-center text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                          >
                            {lead.phone}
                          </a>
                        </p>
                      )}
                      {lead.product ? (
                        <p className="break-words text-muted-foreground">
                          {lead.product.name}
                          {lead.quantity ? ` × ${lead.quantity}` : ""}
                        </p>
                      ) : (
                        <p className="text-muted-foreground">Tư vấn chung</p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {getCountryNameVi(lead.countryCode)} · Phụ trách:{" "}
                        {lead.assignedTo?.email ?? "Chưa phân công"}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-2">
                      {lead.orderId !== null && (
                        <Link
                          href={`/admin/orders/${lead.orderId}`}
                          className={cn(
                            buttonVariants({ variant: "ghost", size: "sm" }),
                            "min-h-10 px-3",
                          )}
                        >
                          Xem đơn hàng
                        </Link>
                      )}
                      <Link
                        href={`${LEADS_PATH}/${lead.id}`}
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
              );
            })}
          </div>

          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Khách hàng</TableHead>
                  <TableHead>Sản phẩm / Nhu cầu</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Phụ trách</TableHead>
                  <TableHead>Thời gian</TableHead>
                  <TableHead className="text-right">
                    <span className="sr-only">Thao tác</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leads.items.map((lead) => {
                  const links = buildContactLinks(lead.phone, lead.email);
                  return (
                    <TableRow key={lead.id}>
                      <TableCell className="min-w-48 whitespace-normal">
                        <Link
                          href={`${LEADS_PATH}/${lead.id}`}
                          className="inline-flex min-h-6 items-center font-medium text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                        >
                          {lead.name}
                        </Link>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                          {links.telHref ? (
                            <a
                              href={links.telHref}
                              className="inline-flex min-h-6 items-center text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                            >
                              {lead.phone}
                            </a>
                          ) : (
                            <span>{lead.phone}</span>
                          )}
                          <span>· {getCountryNameVi(lead.countryCode)}</span>
                        </div>
                      </TableCell>
                      <TableCell className="min-w-48 whitespace-normal">
                        {lead.product ? (
                          <div className="font-medium break-words">
                            {lead.product.name}
                            {lead.quantity ? (
                              <span className="ml-1 font-normal text-muted-foreground">
                                × {lead.quantity}
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">
                            Tư vấn chung
                          </span>
                        )}
                        <div className="text-xs text-muted-foreground">
                          {getLeadSourceLabel(lead.source)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col items-start gap-1">
                          <LeadStatusBadge status={lead.status} />
                          {lead.orderId !== null && (
                            <Link
                              href={`/admin/orders/${lead.orderId}`}
                              className="inline-flex min-h-6 items-center text-xs text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                            >
                              Xem đơn hàng
                            </Link>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">
                        {lead.assignedTo ? (
                          <span className="break-all">
                            {lead.assignedTo.email}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">
                            Chưa phân công
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground tabular-nums">
                        {formatVietnamTime(lead.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Link
                          href={`${LEADS_PATH}/${lead.id}`}
                          aria-label={`Chi tiết yêu cầu của ${lead.name}`}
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
        page={leads.page}
        pageCount={pageCount}
        getHref={(page) =>
          `${LEADS_PATH}${toLeadQueryString({ ...filters, page })}`
        }
      />
    </div>
  );
}
