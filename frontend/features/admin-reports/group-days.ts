import type { DailySalesPoint } from "./types";

export const MAX_DAILY_BARS = 62;

export type ChartBar = {
  key: string;
  label: string;
  from: string;
  to: string;
  orders: number;
  completedVnd: number;
  completedUsd: number;
};

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Turns daily report rows into chart bars:
 * - up to 62 days: one bar per day (label "dd/MM")
 * - more than 62 days: one bar per calendar month (label "MM/yyyy")
 */
export function groupDays(days: readonly DailySalesPoint[]): ChartBar[] {
  if (days.length <= MAX_DAILY_BARS) {
    return days.map((point) => {
      const month = point.date.slice(5, 7);
      const day = point.date.slice(8, 10);
      return {
        key: point.date,
        label: `${day}/${month}`,
        from: point.date,
        to: point.date,
        orders: point.orders,
        completedVnd: point.completedVnd,
        completedUsd: point.completedUsd,
      };
    });
  }

  const byMonth = new Map<string, ChartBar>();

  for (const point of days) {
    const year = point.date.slice(0, 4);
    const month = point.date.slice(5, 7);
    const monthKey = `${year}-${month}`;
    const existing = byMonth.get(monthKey);

    if (existing) {
      existing.to = point.date;
      existing.orders += point.orders;
      existing.completedVnd = roundCurrency(
        existing.completedVnd + point.completedVnd,
      );
      existing.completedUsd = roundCurrency(
        existing.completedUsd + point.completedUsd,
      );
    } else {
      byMonth.set(monthKey, {
        key: monthKey,
        label: `${month}/${year}`,
        from: point.date,
        to: point.date,
        orders: point.orders,
        completedVnd: point.completedVnd,
        completedUsd: point.completedUsd,
      });
    }
  }

  return Array.from(byMonth.values());
}

/** Computes round y-axis ticks (0 and a nice top, 3 to 5 ticks; [0, 1] when max is 0). */
export function buildAxisTicks(maxValue: number): number[] {
  if (maxValue <= 0) return [0, 1];

  let magnitude = 1;
  let step = 1;

  while (true) {
    const candidates = [magnitude, magnitude * 2, magnitude * 5];
    const match = candidates.find(
      (candidate) => Math.ceil(maxValue / candidate) <= 4,
    );
    if (match !== undefined) {
      step = match;
      break;
    }
    magnitude *= 10;
  }

  const intervals = Math.max(2, Math.ceil(maxValue / step));
  return Array.from({ length: intervals + 1 }, (_, index) => index * step);
}

/** Selects at most maxLabels evenly spaced indices, always including first and last. */
export function getVisibleLabelIndices(
  count: number,
  maxLabels: number,
): Set<number> {
  const indices = new Set<number>();
  if (count <= 0) return indices;
  if (count <= maxLabels) {
    for (let index = 0; index < count; index += 1) {
      indices.add(index);
    }
    return indices;
  }

  const targetCount = Math.max(2, maxLabels);
  for (let index = 0; index < targetCount; index += 1) {
    indices.add(Math.round((index * (count - 1)) / (targetCount - 1)));
  }
  return indices;
}
