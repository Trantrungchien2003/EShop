"use client";

import { useId, useState, type KeyboardEvent, type PointerEvent } from "react";

import { formatPrice, type Currency } from "@/lib/format-price";
import { cn } from "@/lib/utils";

import {
  buildPaths,
  buildTicks,
  labelIndices,
  nearestIndex,
  niceMax,
  shortDate,
  toCoordinates,
  type ChartPoint,
} from "../dashboard-math";

const WIDTH = 600;
const HEIGHT = 200;

const COMPACT: Record<Currency, Intl.NumberFormat> = {
  VND: new Intl.NumberFormat("vi-VN", {
    notation: "compact",
    maximumFractionDigits: 1,
  }),
  USD: new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  }),
};

type RevenueChartProps = {
  title: string;
  currency: Currency;
  points: ChartPoint[];
};

/** One currency per chart: VND and USD are never drawn on the same axis. */
export function RevenueChart({ title, currency, points }: RevenueChartProps) {
  const gradientId = `revenue-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [active, setActive] = useState<number | null>(null);

  const values = points.map((point) => point.value);
  const total = values.reduce((sum, value) => sum + value, 0);
  const max = niceMax(Math.max(0, ...values));
  const ticks = buildTicks(max);
  const coordinates = toCoordinates(values, max, WIDTH, HEIGHT);
  const { line, area } = buildPaths(coordinates, HEIGHT);
  const labels = labelIndices(points.length, 4);
  const activePoint = active === null ? null : points[active];
  const activeAt = active === null ? null : coordinates[active];

  function choose(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    setActive(
      nearestIndex((event.clientX - box.left) / box.width, points.length),
    );
  }

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const last = points.length - 1;
    const current = active ?? last;
    const next =
      event.key === "ArrowLeft"
        ? Math.max(0, current - 1)
        : event.key === "ArrowRight"
          ? Math.min(last, current + 1)
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    setActive(next);
  }

  const leftPercent = activeAt ? (activeAt.x / WIDTH) * 100 : 0;

  return (
    <section className="min-w-0 rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div className="space-y-1">
          <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
          <p className="font-heading text-2xl font-semibold tracking-tight tabular-nums">
            {formatPrice(total, currency)}
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          Đơn hoàn tất, theo ngày đặt
        </p>
      </div>

      {total === 0 && (
        <p className="mt-3 text-sm text-muted-foreground">
          Chưa có đơn hoàn tất nào trong khoảng này.
        </p>
      )}

      <div className="mt-4 flex min-w-0 gap-2">
        <div
          aria-hidden="true"
          className="relative h-48 w-12 shrink-0 text-right text-[0.7rem] text-muted-foreground tabular-nums"
        >
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 translate-y-1/2 leading-none whitespace-nowrap"
              style={{ bottom: `${(tick / max) * 100}%` }}
            >
              {COMPACT[currency].format(tick)}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div
            role="group"
            tabIndex={0}
            aria-label={`${title}. Dùng phím mũi tên trái, phải để xem từng ngày.`}
            onPointerMove={choose}
            onPointerDown={choose}
            onPointerLeave={() => setActive(null)}
            onFocus={() => setActive(points.length - 1)}
            onBlur={() => setActive(null)}
            onKeyDown={move}
            className="relative h-48 touch-pan-y rounded-md focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
          >
            <svg
              aria-hidden="true"
              viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
              preserveAspectRatio="none"
              className="absolute inset-0 size-full overflow-visible"
            >
              <defs>
                <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="var(--chart-1)"
                    stopOpacity="0.28"
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--chart-1)"
                    stopOpacity="0"
                  />
                </linearGradient>
              </defs>
              {ticks.map((tick) => (
                <line
                  key={tick}
                  x1="0"
                  x2={WIDTH}
                  y1={HEIGHT - (tick / max) * HEIGHT}
                  y2={HEIGHT - (tick / max) * HEIGHT}
                  stroke="currentColor"
                  className="text-foreground/10"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              <path d={area} fill={`url(#${gradientId})`} />
              <path
                d={line}
                pathLength={1}
                fill="none"
                stroke="var(--chart-1)"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className="admin-chart-line"
              />
            </svg>

            {activeAt && activePoint && (
              <>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-px bg-foreground/20"
                  style={{ left: `${leftPercent}%` }}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-1) ring-2 ring-card"
                  style={{
                    left: `${leftPercent}%`,
                    top: `${(activeAt.y / HEIGHT) * 100}%`,
                  }}
                />
                <div
                  className={cn(
                    "pointer-events-none absolute top-0 z-10 min-w-36 rounded-lg border bg-popover px-3 py-2 text-xs shadow-lg",
                    leftPercent < 30
                      ? "translate-x-2"
                      : leftPercent > 70
                        ? "-translate-x-[calc(100%+0.5rem)]"
                        : "-translate-x-1/2",
                  )}
                  style={{ left: `${leftPercent}%` }}
                >
                  <p className="font-medium">{shortDate(activePoint.date)}</p>
                  <p className="mt-0.5 font-semibold tabular-nums">
                    {formatPrice(activePoint.value, currency)}
                  </p>
                  <p className="text-muted-foreground tabular-nums">
                    {activePoint.orders} đơn đặt trong ngày
                  </p>
                </div>
              </>
            )}
          </div>

          <div
            aria-hidden="true"
            className="relative mt-2 h-4 text-[0.7rem] text-muted-foreground tabular-nums"
          >
            {labels.map((index) => (
              <span
                key={index}
                className={cn(
                  "absolute",
                  index === 0
                    ? "left-0"
                    : index === points.length - 1
                      ? "right-0"
                      : "-translate-x-1/2",
                )}
                style={
                  index === 0 || index === points.length - 1
                    ? undefined
                    : { left: `${(coordinates[index].x / WIDTH) * 100}%` }
                }
              >
                {shortDate(points[index].date)}
              </span>
            ))}
          </div>
        </div>
      </div>

      <details className="group mt-3 text-sm">
        <summary className="cursor-pointer rounded-sm text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none">
          Xem dạng bảng
        </summary>
        <div className="relative mt-2 max-h-64 overflow-y-auto rounded-lg border">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">{title}, từng ngày</caption>
            <thead className="sticky top-0 bg-popover text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">
                  Ngày
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Đơn đặt
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Doanh thu
                </th>
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr
                  key={point.date}
                  className="border-t transition-colors duration-150 hover:bg-accent/80 motion-reduce:transition-none dark:hover:bg-white/[0.055]"
                >
                  <th scope="row" className="px-3 py-1.5 font-normal">
                    {shortDate(point.date)}
                  </th>
                  <td className="px-3 py-1.5 text-right tabular-nums">
                    {point.orders}
                  </td>
                  <td className="px-3 py-1.5 text-right tabular-nums">
                    {formatPrice(point.value, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
