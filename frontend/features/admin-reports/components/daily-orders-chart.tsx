"use client";

import { useState } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

import {
  buildAxisTicks,
  getVisibleLabelIndices,
  groupDays,
  MAX_DAILY_BARS,
} from "../group-days";
import { formatVietnameseDate } from "../report-filters";
import type { DailySalesPoint } from "../types";

type DailyOrdersChartProps = {
  days: DailySalesPoint[];
};

function getTooltipAlignClass(index: number, total: number): string {
  if (total <= 1) return "left-1/2 -translate-x-1/2";
  const ratio = (index + 0.5) / total;
  if (ratio < 0.35) return "left-0";
  if (ratio > 0.65) return "right-0";
  return "left-1/2 -translate-x-1/2";
}

export function DailyOrdersChart({ days }: DailyOrdersChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const isMonthly = days.length > MAX_DAILY_BARS;
  const bars = groupDays(days);
  const maxOrders = bars.reduce((max, bar) => Math.max(max, bar.orders), 0);
  const allZero = maxOrders === 0;
  const ticks = buildAxisTicks(maxOrders);
  const topTick = ticks[ticks.length - 1] ?? 1;
  const visibleLabels = getVisibleLabelIndices(bars.length, isMonthly ? 5 : 7);
  // Phones have room for about three labels; the others appear from the sm breakpoint.
  const phoneLabels = getVisibleLabelIndices(bars.length, 3);

  const title = isMonthly ? "Số đơn theo tháng" : "Số đơn theo ngày";
  const columnGapClass = bars.length > 31 ? "gap-0.5" : "gap-1";

  return (
    <Card className="min-w-0 overflow-visible">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="min-w-0 pt-2">
          <div className="flex min-w-0 items-stretch">
            {/* Y-axis ticks */}
            <div
              aria-hidden="true"
              className="relative h-[200px] w-9 shrink-0 pr-2 text-right text-xs text-muted-foreground tabular-nums"
            >
              {ticks.map((tick) => (
                <span
                  key={tick}
                  className="absolute right-2 translate-y-1/2 leading-none"
                  style={{ bottom: `${(tick / topTick) * 100}%` }}
                >
                  {tick}
                </span>
              ))}
            </div>

            {/* Plot area + X-axis */}
            <div className="min-w-0 flex-1">
              <div className="relative h-[200px]">
                {/* Horizontal hairline gridlines */}
                {ticks.map((tick) => (
                  <div
                    key={tick}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 border-t border-border"
                    style={{ bottom: `${(tick / topTick) * 100}%` }}
                  />
                ))}

                {/* Bar slots */}
                <div
                  role="list"
                  aria-label={title}
                  className={cn(
                    "relative z-10 flex h-full min-w-0 items-end",
                    columnGapClass,
                  )}
                >
                  {bars.map((bar, index) => {
                    const heightPercent =
                      bar.orders > 0 ? (bar.orders / topTick) * 100 : 0;
                    const vndText = formatPrice(bar.completedVnd, "VND");
                    const usdText = formatPrice(bar.completedUsd, "USD");
                    const ariaLabel = `${bar.label}: ${bar.orders} đơn, hoàn tất ${vndText}, ${usdText}`;
                    const isActive = activeIndex === index;
                    const tooltipHeading = isMonthly
                      ? `Tháng ${bar.label}`
                      : formatVietnameseDate(bar.from);

                    return (
                      <div
                        key={bar.key}
                        role="listitem"
                        tabIndex={0}
                        aria-label={ariaLabel}
                        onMouseEnter={() => setActiveIndex(index)}
                        onMouseLeave={() =>
                          setActiveIndex((current) =>
                            current === index ? null : current,
                          )
                        }
                        onFocus={() => setActiveIndex(index)}
                        onBlur={() =>
                          setActiveIndex((current) =>
                            current === index ? null : current,
                          )
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Escape") {
                            setActiveIndex(null);
                          }
                        }}
                        className="relative flex h-full min-w-0 flex-1 cursor-default items-end justify-center rounded-sm outline-none hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {isActive && (
                          <div
                            role="tooltip"
                            className={cn(
                              "pointer-events-none absolute bottom-full z-20 mb-2 w-max max-w-52 rounded-md border border-border bg-popover px-2.5 py-2 text-xs text-popover-foreground shadow-md",
                              getTooltipAlignClass(index, bars.length),
                            )}
                          >
                            <div className="font-medium">{tooltipHeading}</div>
                            <div className="tabular-nums">{bar.orders} đơn</div>
                            <div className="text-muted-foreground tabular-nums">
                              Hoàn tất: {vndText}
                            </div>
                            <div className="text-muted-foreground tabular-nums">
                              {usdText}
                            </div>
                          </div>
                        )}

                        {bar.orders > 0 && (
                          <div
                            aria-hidden="true"
                            className="min-h-[2px] w-full max-w-6 rounded-t-[4px] bg-primary"
                            style={{ height: `${heightPercent}%` }}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* X-axis labels */}
              {bars.length > 0 && (
                <div
                  aria-hidden="true"
                  className="relative mt-2 h-4 text-xs text-muted-foreground tabular-nums"
                >
                  {bars.map((bar, index) => {
                    if (!visibleLabels.has(index)) return null;
                    const isFirst = index === 0;
                    const isLast = bars.length > 1 && index === bars.length - 1;

                    if (isFirst) {
                      return (
                        <span
                          key={bar.key}
                          className="absolute top-0 left-0 whitespace-nowrap"
                        >
                          {bar.label}
                        </span>
                      );
                    }

                    if (isLast) {
                      return (
                        <span
                          key={bar.key}
                          className="absolute top-0 right-0 whitespace-nowrap"
                        >
                          {bar.label}
                        </span>
                      );
                    }

                    const centerPercent = ((index + 0.5) / bars.length) * 100;
                    return (
                      <span
                        key={bar.key}
                        className={cn(
                          "absolute top-0 -translate-x-1/2 whitespace-nowrap",
                          !phoneLabels.has(index) && "hidden sm:inline",
                        )}
                        style={{ left: `${centerPercent}%` }}
                      >
                        {bar.label}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {allZero && (
          <p className="text-sm text-muted-foreground">
            Chưa có đơn hàng trong kỳ này.
          </p>
        )}

        <details className="border-t border-border pt-2">
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-medium text-foreground select-none hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0">
            Xem dạng bảng
          </summary>
          <div className="mt-3">
            <Table scrollLabel="Bảng đơn hàng theo thời gian">
              <TableHeader>
                <TableRow>
                  <TableHead>{isMonthly ? "Tháng" : "Ngày"}</TableHead>
                  <TableHead className="text-right">Số đơn</TableHead>
                  <TableHead className="text-right">Hoàn tất VND</TableHead>
                  <TableHead className="text-right">Hoàn tất USD</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bars.map((bar) => (
                  <TableRow key={bar.key}>
                    <TableCell className="tabular-nums">
                      {isMonthly ? bar.label : formatVietnameseDate(bar.from)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {bar.orders}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatPrice(bar.completedVnd, "VND")}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatPrice(bar.completedUsd, "USD")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </details>
      </CardContent>
    </Card>
  );
}
