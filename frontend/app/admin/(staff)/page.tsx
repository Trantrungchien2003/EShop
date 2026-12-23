import {
  ArrowRightIcon,
  MessageSquareQuoteIcon,
  PackageCheckIcon,
  ShoppingCartIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { FreshContent } from "@/components/fresh-content";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { FollowUp } from "@/features/admin-customers/customers";
import { FollowUps } from "@/features/admin-customers/components/follow-ups";
import type { LeadCounts } from "@/features/admin-leads/types";
import type { OrderCounts } from "@/features/admin-orders/types";
import { getFromApi } from "@/lib/api/server-api";
import { requireStaff } from "@/lib/auth/current-user";
import { hasAnyRole } from "@/lib/auth/roles";

export const metadata: Metadata = { title: "Tổng quan" };

export default async function AdminPage() {
  const { email, roles } = await requireStaff();
  const canViewSalesOverview = hasAnyRole(roles, ["Sales"]);

  if (!canViewSalesOverview) {
    return (
      <div className="max-w-xl space-y-2">
        <h1 className="font-heading text-2xl font-semibold">Tổng quan</h1>
        <p className="text-muted-foreground">
          Xin chào {email}. Chào mừng bạn đến trang quản trị EShop.
        </p>
      </div>
    );
  }

  return (
    <FreshContent>
      <SalesOverview email={email} />
    </FreshContent>
  );
}

async function SalesOverview({ email }: { email: string }) {
  const [orderCounts, leadCounts, due] = await Promise.all([
    getFromApi<OrderCounts>("/api/admin/orders/counts"),
    getFromApi<LeadCounts>("/api/admin/leads/counts"),
    getFromApi<FollowUp[]>("/api/admin/customers/follow-ups"),
  ]);

  if (!orderCounts || !leadCounts || !due) {
    throw new Error("Overview counts are missing in the API.");
  }

  const cards = [
    {
      href: "/admin/orders?status=new",
      title: "Đơn hàng mới",
      description: "Đơn vừa đặt, cần liên hệ xác nhận và báo phí vận chuyển.",
      count: orderCounts.new,
      icon: ShoppingCartIcon,
    },
    {
      href: "/admin/orders?status=confirmed",
      title: "Đơn chờ giao",
      description: "Đơn đã xác nhận, sẵn sàng bàn giao cho đơn vị vận chuyển.",
      count: orderCounts.confirmed,
      icon: PackageCheckIcon,
    },
    {
      href: "/admin/leads?status=new",
      title: "Yêu cầu báo giá mới",
      description: "Khách vừa gửi yêu cầu báo giá hoặc tư vấn, chưa liên hệ.",
      count: leadCounts.new,
      icon: MessageSquareQuoteIcon,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold">Tổng quan</h1>
        <p className="text-sm text-muted-foreground">Xin chào {email}.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="group block rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <Card className="h-full transition-colors group-hover:bg-muted/40">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle>{card.title}</CardTitle>
                    <Icon
                      className="size-5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </div>
                  <CardDescription>{card.description}</CardDescription>
                </CardHeader>
                <CardContent className="mt-auto flex items-end justify-between gap-2">
                  <span className="text-3xl font-bold tracking-tight tabular-nums">
                    {card.count}
                  </span>
                  <span className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-primary group-hover:underline sm:min-h-0">
                    Xem danh sách
                    <ArrowRightIcon className="size-4" aria-hidden="true" />
                  </span>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
      <FollowUps
        title="Chăm sóc khách hôm nay"
        items={due.slice(0, 5)}
        overview
      />
    </div>
  );
}
