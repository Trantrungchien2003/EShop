import {
  ArrowLeftIcon,
  ExternalLinkIcon,
  MailIcon,
  MessageCircleIcon,
  PhoneIcon,
  ShoppingCartIcon,
} from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatVietnamTime } from "@/lib/vietnam-time";

import { getCountryNameVi } from "../countries";
import { LEADS_PATH } from "../lead-filters";
import {
  buildContactLinks,
  getLanguageLabel,
  getLeadSourceLabel,
} from "../lead-labels";
import type { LeadAssignee, LeadDetail } from "../types";
import { LeadStatusBadge, LinkedOrderStatusBadge } from "./lead-status-badge";
import { LeadUpdateForm } from "./lead-update-form";

type LeadDetailViewProps = {
  lead: LeadDetail;
  assignees: LeadAssignee[];
};

export function LeadDetailView({ lead, assignees }: LeadDetailViewProps) {
  const links = buildContactLinks(lead.phone, lead.email);
  const canCreateOrder =
    lead.order === null || lead.order.status === "cancelled";

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          href={LEADS_PATH}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "-ml-2 min-h-10 gap-1.5 sm:min-h-8",
          )}
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          Danh sách yêu cầu báo giá
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-2xl font-semibold break-words">
                {lead.name}
              </h1>
              <LeadStatusBadge status={lead.status} />
            </div>
            <p className="text-sm text-muted-foreground">
              Gửi lúc {formatVietnamTime(lead.createdAt)} · Nguồn:{" "}
              {getLeadSourceLabel(lead.source)}
            </p>
            {lead.chatNumber !== null && (
              <Link
                href={`/admin/chats/${lead.chatNumber}`}
                className="inline-flex min-h-11 items-center text-sm font-medium text-primary-text underline-offset-4 hover:underline sm:min-h-0"
              >
                Xem cuộc trò chuyện #{lead.chatNumber} với trợ lý AI
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {lead.order && (
              <Link
                href={`/admin/orders/${lead.order.id}`}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "min-h-10 gap-2 px-4 sm:min-h-8",
                )}
              >
                <span className="font-mono">{lead.order.code}</span>
                <LinkedOrderStatusBadge status={lead.order.status} />
                <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
              </Link>
            )}

            {canCreateOrder && (
              <Link
                href={`${LEADS_PATH}/${lead.id}/order`}
                className={cn(
                  buttonVariants(),
                  "min-h-10 gap-1.5 px-4 sm:min-h-8",
                )}
              >
                <ShoppingCartIcon className="size-4" aria-hidden="true" />
                Tạo đơn hàng
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Thông tin liên hệ</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Số điện thoại</dt>
                  <dd className="mt-0.5 font-medium">
                    {links.telHref ? (
                      <a
                        href={links.telHref}
                        className="inline-flex min-h-10 items-center text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none sm:min-h-8"
                      >
                        {lead.phone}
                      </a>
                    ) : (
                      lead.phone
                    )}
                    {lead.phone && (
                      <Link
                        className="ml-2 text-xs text-primary-text hover:underline"
                        href={
                          "/admin/customers/profile?phone=" +
                          encodeURIComponent(lead.phone)
                        }
                      >
                        Hồ sơ khách
                      </Link>
                    )}
                  </dd>
                </div>

                <div>
                  <dt className="text-muted-foreground">Email</dt>
                  <dd className="mt-0.5 break-all">
                    {links.mailtoHref && lead.email ? (
                      <a
                        href={links.mailtoHref}
                        className="inline-flex min-h-10 items-center text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none sm:min-h-8"
                      >
                        {lead.email}
                      </a>
                    ) : (
                      <span className="text-muted-foreground">Không có</span>
                    )}
                    {!lead.phone && lead.email && (
                      <Link
                        className="ml-2 text-xs text-primary-text hover:underline"
                        href={
                          "/admin/customers/profile?email=" +
                          encodeURIComponent(lead.email)
                        }
                      >
                        Hồ sơ khách
                      </Link>
                    )}
                  </dd>
                </div>

                <div>
                  <dt className="text-muted-foreground">Quốc gia</dt>
                  <dd className="mt-0.5 font-medium">
                    {getCountryNameVi(lead.countryCode)}
                  </dd>
                </div>

                <div>
                  <dt className="text-muted-foreground">Ngôn ngữ</dt>
                  <dd className="mt-0.5">{getLanguageLabel(lead.language)}</dd>
                </div>

                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">
                    Thời điểm đồng ý xử lý dữ liệu
                  </dt>
                  <dd className="mt-0.5 tabular-nums">
                    {lead.consentAt
                      ? formatVietnamTime(lead.consentAt)
                      : "Chưa có"}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                {links.telHref && (
                  <a
                    href={links.telHref}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "min-h-10 gap-1.5 px-3 sm:min-h-8",
                    )}
                  >
                    <PhoneIcon className="size-4" aria-hidden="true" />
                    Gọi điện
                  </a>
                )}

                {links.zaloHref && (
                  <a
                    href={links.zaloHref}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "min-h-10 gap-1.5 px-3 sm:min-h-8",
                    )}
                  >
                    <MessageCircleIcon className="size-4" aria-hidden="true" />
                    Nhắn Zalo
                    <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
                  </a>
                )}

                {links.whatsAppHref && (
                  <a
                    href={links.whatsAppHref}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "min-h-10 gap-1.5 px-3 sm:min-h-8",
                    )}
                  >
                    <MessageCircleIcon className="size-4" aria-hidden="true" />
                    Nhắn WhatsApp
                    <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
                  </a>
                )}

                {links.mailtoHref && (
                  <a
                    href={links.mailtoHref}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "min-h-10 gap-1.5 px-3 sm:min-h-8",
                    )}
                  >
                    <MailIcon className="size-4" aria-hidden="true" />
                    Gửi email
                  </a>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Nội dung yêu cầu</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              {lead.product && (
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium break-words">
                      {lead.product.name}
                    </span>
                    {lead.product.isQuoteOnly && (
                      <Badge variant="outline">Chỉ báo giá</Badge>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    SKU: {lead.product.sku}
                    {lead.quantity !== null
                      ? ` · Số lượng quan tâm: ${lead.quantity}`
                      : ""}
                  </p>
                </div>
              )}

              {!lead.product && lead.quantity !== null && (
                <p className="text-muted-foreground">
                  Số lượng quan tâm:{" "}
                  <span className="font-medium text-foreground">
                    {lead.quantity}
                  </span>
                </p>
              )}

              <div>
                <p className="text-muted-foreground">Lời nhắn của khách</p>
                <p className="mt-1 rounded-md border border-border bg-muted/30 p-3 break-words whitespace-pre-wrap">
                  {lead.message || "Không có lời nhắn."}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0">
          <LeadUpdateForm lead={lead} assignees={assignees} />
        </div>
      </div>
    </div>
  );
}
