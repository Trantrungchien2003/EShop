import {
  BarcodeIcon,
  CalendarCheckIcon,
  CircleDollarSignIcon,
  MessageCircleQuestionIcon,
  MessageSquareQuoteIcon,
  PackageCheckIcon,
  ShoppingCartIcon,
  StarIcon,
  TriangleAlertIcon,
  WrenchIcon,
} from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { formatPrice } from "@/lib/format-price";

import type { DashboardData, DashboardReport } from "../types";
import { KpiTile } from "./kpi-tile";
import { RankedList, type RankedItem } from "./ranked-list";
import { RevenueChart } from "./revenue-chart";
import { StatusBars } from "./status-bars";

type DashboardViewProps = {
  data: DashboardData;
  /** Sales staff's follow-ups, built by the page from its own feature. */
  followUps?: ReactNode;
};

const LONG_DATE = new Intl.DateTimeFormat("vi-VN", {
  weekday: "long",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

export function DashboardView({ data, followUps }: DashboardViewProps) {
  const { report } = data;
  const today = report?.days.find((day) => day.date === data.today);
  const tiles = buildTiles(data, today);
  const hasUsd =
    !!report &&
    (report.days.some((day) => day.completedUsd > 0) ||
      report.sales.some(
        (sale) => sale.currency === "usd" && sale.completedTotal > 0,
      ));

  const lists: ReactNode[] = [];
  if (report === undefined && data.orders) {
    lists.push(
      <StatusBars
        key="statuses"
        title="Đơn theo trạng thái"
        note="Tất cả đơn hiện có."
        counts={data.orders}
      />,
    );
  }
  if (report !== undefined) {
    lists.push(
      <RankedList
        key="best-sellers"
        title="Bán chạy 30 ngày"
        action={{ href: "/admin/reports", label: "Xem báo cáo" }}
        items={report === null ? null : bestSellerItems(report.bestSellers)}
        empty="Chưa có đơn nào trong 30 ngày qua."
      />,
    );
  }
  if (data.lowStock !== undefined) {
    lists.push(
      <RankedList
        key="low-stock"
        title="Sắp hết hàng"
        action={{ href: "/admin/stock?lowStock=true", label: "Xem kho" }}
        items={
          data.lowStock === null
            ? null
            : data.lowStock.items.map((item) => ({
                key: String(item.productId),
                href: `/admin/stock/${item.productId}`,
                name: item.name,
                detail: `${item.sku} · báo khi còn ${item.lowStockLevel ?? 0}`,
                value: `Còn ${item.stock}`,
              }))
        }
        empty="Không có sản phẩm nào dưới mức báo."
      />,
    );
  }
  if (followUps)
    lists.push(
      <div key="follow-ups" className="min-w-0">
        {followUps}
      </div>,
    );

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Tổng quan
        </h1>
        <p className="text-sm text-muted-foreground first-letter:uppercase">
          {LONG_DATE.format(new Date(`${data.today}T00:00:00Z`))}
        </p>
      </div>

      {tiles.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))]">
          {tiles.map((tile) => (
            <KpiTile key={tile.href + tile.label} {...tile} />
          ))}
        </div>
      )}

      {report !== undefined && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="min-w-0 space-y-4 lg:col-span-2">
            {report === null ? (
              <p className="rounded-xl border bg-card p-5 text-sm text-muted-foreground">
                Không tải được báo cáo doanh thu.
              </p>
            ) : (
              <>
                <RevenueChart
                  title="Doanh thu 30 ngày (VND)"
                  currency="VND"
                  points={report.days.map((day) => ({
                    date: day.date,
                    value: day.completedVnd,
                    orders: day.orders,
                  }))}
                />
                {hasUsd && (
                  <RevenueChart
                    title="Doanh thu 30 ngày (USD)"
                    currency="USD"
                    points={report.days.map((day) => ({
                      date: day.date,
                      value: day.completedUsd,
                      orders: day.orders,
                    }))}
                  />
                )}
              </>
            )}
          </div>
          {report && (
            <StatusBars
              title="Đơn theo trạng thái"
              note="Đơn đặt trong 30 ngày qua."
              counts={report.orders}
            />
          )}
        </div>
      )}

      {lists.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-3">{lists}</div>
      )}
    </div>
  );
}

type Tile = ComponentProps<typeof KpiTile>;

function buildTiles(
  data: DashboardData,
  today:
    { orders: number; completedVnd: number; completedUsd: number } | undefined,
): Tile[] {
  const tiles: Tile[] = [];
  if (data.orders !== undefined) {
    tiles.push({
      href: "/admin/orders?status=new",
      label: "Đơn chờ xác nhận",
      value: data.orders?.new ?? null,
      hint: "Cần gọi khách xác nhận",
      icon: ShoppingCartIcon,
      accent: true,
    });
  }
  if (data.report !== undefined) {
    tiles.push(
      {
        href: "/admin/orders",
        label: "Đơn đặt hôm nay",
        value: data.report === null ? null : (today?.orders ?? 0),
        icon: CalendarCheckIcon,
      },
      {
        href: "/admin/reports",
        label: "Doanh thu hôm nay",
        value:
          data.report === null
            ? null
            : formatPrice(today?.completedVnd ?? 0, "VND"),
        hint:
          today && today.completedUsd > 0
            ? `và ${formatPrice(today.completedUsd, "USD")} · đơn hoàn tất`
            : "Đơn đặt hôm nay đã hoàn tất",
        icon: CircleDollarSignIcon,
      },
    );
  }
  if (data.orders !== undefined) {
    tiles.push({
      href: "/admin/orders?status=confirmed",
      label: "Đơn chờ giao",
      value: data.orders?.confirmed ?? null,
      hint: "Đã xác nhận, cần bàn giao",
      icon: PackageCheckIcon,
    });
  }
  if (data.newLeads !== undefined) {
    tiles.push({
      href: "/admin/leads?status=new",
      label: "Yêu cầu báo giá mới",
      value: data.newLeads,
      hint: "Chưa liên hệ",
      icon: MessageSquareQuoteIcon,
    });
  }
  if (data.pendingQuestions !== undefined) {
    tiles.push({
      href: "/admin/questions",
      label: "Câu hỏi chờ trả lời",
      value: data.pendingQuestions,
      icon: MessageCircleQuestionIcon,
    });
  }
  if (data.lowReviews !== undefined) {
    tiles.push({
      href: "/admin/reviews?status=visible",
      label: "Đánh giá 1–2 sao",
      value: data.lowReviews,
      hint: "Đang hiện trên web",
      icon: StarIcon,
    });
  }
  if (data.lowStock !== undefined) {
    tiles.push({
      href: "/admin/stock?lowStock=true",
      label: "Sắp hết hàng",
      value: data.lowStock?.total ?? null,
      hint: "Sản phẩm dưới mức báo",
      icon: TriangleAlertIcon,
      accent: data.orders === undefined,
    });
  }
  if (data.repairs !== undefined) {
    tiles.push({
      href: "/admin/repairs",
      label: "Phiếu sửa chữa đang mở",
      value: data.repairs?.open ?? null,
      hint: data.repairs
        ? `${data.repairs.ready} máy chờ trả khách`
        : undefined,
      icon: WrenchIcon,
    });
  }
  if (data.ordersAwaitingSerials !== undefined) {
    tiles.push({
      href: "/admin/stock/orders",
      label: "Đơn chờ gán serial",
      value: data.ordersAwaitingSerials,
      icon: BarcodeIcon,
    });
  }
  return tiles;
}

function bestSellerItems(items: DashboardReport["bestSellers"]): RankedItem[] {
  const top = items.slice(0, 5);
  const most = Math.max(1, ...top.map((item) => item.quantity));
  return top.map((item) => ({
    key: String(item.productId),
    href: `/admin/products/${item.productId}`,
    name: item.name,
    detail: [
      item.sku,
      item.salesVnd > 0 ? formatPrice(item.salesVnd, "VND") : null,
      item.salesUsd > 0 ? formatPrice(item.salesUsd, "USD") : null,
    ]
      .filter(Boolean)
      .join(" · "),
    value: `${item.quantity} cái`,
    share: item.quantity / most,
  }));
}
