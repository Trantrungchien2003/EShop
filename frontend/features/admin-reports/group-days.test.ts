import { describe, expect, it } from "vitest";

import {
  buildAxisTicks,
  getVisibleLabelIndices,
  groupDays,
  MAX_DAILY_BARS,
} from "./group-days";
import type { DailySalesPoint } from "./types";

function makeDays(startIso: string, count: number): DailySalesPoint[] {
  const [year, month, day] = startIso.split("-").map(Number);
  const startMs = Date.UTC(year, month - 1, day);
  const msPerDay = 24 * 60 * 60 * 1000;

  return Array.from({ length: count }, (_, index) => {
    const date = new Date(startMs + index * msPerDay);
    const iso = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
    return {
      date: iso,
      orders: 1,
      completedVnd: 100000,
      completedUsd: 10.1,
    };
  });
}

describe("groupDays", () => {
  it("keeps one bar per day with dd/MM labels when at most 62 days", () => {
    const days = makeDays("2024-03-01", MAX_DAILY_BARS);
    const bars = groupDays(days);

    expect(bars).toHaveLength(62);
    expect(bars[0]).toEqual({
      key: "2024-03-01",
      label: "01/03",
      from: "2024-03-01",
      to: "2024-03-01",
      orders: 1,
      completedVnd: 100000,
      completedUsd: 10.1,
    });
    expect(bars[61]).toEqual({
      key: "2024-05-01",
      label: "01/05",
      from: "2024-05-01",
      to: "2024-05-01",
      orders: 1,
      completedVnd: 100000,
      completedUsd: 10.1,
    });
  });

  it("groups by calendar month with MM/yyyy labels when more than 62 days", () => {
    const days = makeDays("2024-03-15", 63);
    const bars = groupDays(days);

    expect(bars).toEqual([
      {
        key: "2024-03",
        label: "03/2024",
        from: "2024-03-15",
        to: "2024-03-31",
        orders: 17,
        completedVnd: 1700000,
        completedUsd: 171.7,
      },
      {
        key: "2024-04",
        label: "04/2024",
        from: "2024-04-01",
        to: "2024-04-30",
        orders: 30,
        completedVnd: 3000000,
        completedUsd: 303,
      },
      {
        key: "2024-05",
        label: "05/2024",
        from: "2024-05-01",
        to: "2024-05-16",
        orders: 16,
        completedVnd: 1600000,
        completedUsd: 161.6,
      },
    ]);
  });

  it("returns an empty array for empty input", () => {
    expect(groupDays([])).toEqual([]);
  });
});

describe("buildAxisTicks", () => {
  it("returns [0, 1] when all values are zero", () => {
    expect(buildAxisTicks(0)).toEqual([0, 1]);
  });

  it("returns 3 to 5 round integer ticks covering the maximum", () => {
    expect(buildAxisTicks(1)).toEqual([0, 1, 2]);
    expect(buildAxisTicks(4)).toEqual([0, 1, 2, 3, 4]);
    expect(buildAxisTicks(5)).toEqual([0, 2, 4, 6]);
    expect(buildAxisTicks(10)).toEqual([0, 5, 10]);
    expect(buildAxisTicks(18)).toEqual([0, 5, 10, 15, 20]);
    expect(buildAxisTicks(45)).toEqual([0, 20, 40, 60]);
    expect(buildAxisTicks(95)).toEqual([0, 50, 100]);
  });
});

describe("getVisibleLabelIndices", () => {
  it("returns all indices when count fits within maxLabels", () => {
    expect(Array.from(getVisibleLabelIndices(5, 7))).toEqual([0, 1, 2, 3, 4]);
  });

  it("always includes first and last index when downsampling", () => {
    const indices = Array.from(getVisibleLabelIndices(30, 7));
    expect(indices).toHaveLength(7);
    expect(indices[0]).toBe(0);
    expect(indices[indices.length - 1]).toBe(29);
  });
});
