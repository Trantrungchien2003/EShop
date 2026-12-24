import { describe, expect, it } from "vitest";

import {
  buildPaths,
  buildTicks,
  labelIndices,
  nearestIndex,
  niceMax,
  shortDate,
  toCoordinates,
} from "./dashboard-math";

describe("niceMax", () => {
  it("rounds up to 1, 2 or 5 times a power of ten", () => {
    expect(niceMax(0)).toBe(1);
    expect(niceMax(7)).toBe(10);
    expect(niceMax(12)).toBe(20);
    expect(niceMax(2_000_000)).toBe(2_000_000);
    expect(niceMax(3_400_000)).toBe(5_000_000);
    expect(niceMax(0.4)).toBe(0.5);
  });
});

describe("buildTicks", () => {
  it("splits the axis into round steps from zero", () => {
    expect(buildTicks(20)).toEqual([0, 5, 10, 15, 20]);
    expect(buildTicks(5_000_000)).toEqual([
      0, 1_000_000, 2_000_000, 3_000_000, 4_000_000, 5_000_000,
    ]);
    expect(buildTicks(10)).toEqual([0, 2, 4, 6, 8, 10]);
  });
});

describe("toCoordinates and buildPaths", () => {
  it("spreads points across the width and draws y upwards", () => {
    const points = toCoordinates([0, 5, 10], 10, 100, 50);
    expect(points).toEqual([
      { x: 0, y: 50 },
      { x: 50, y: 25 },
      { x: 100, y: 0 },
    ]);
    expect(buildPaths(points, 50)).toEqual({
      line: "M0,50 L50,25 L100,0",
      area: "M0,50 L50,25 L100,0 L100,50 L0,50 Z",
    });
  });

  it("centres a single point and draws nothing without points", () => {
    expect(toCoordinates([4], 10, 100, 50)).toEqual([{ x: 50, y: 30 }]);
    expect(buildPaths([], 50)).toEqual({ line: "", area: "" });
  });
});

describe("nearestIndex", () => {
  it("picks the closest point and stays inside the range", () => {
    expect(nearestIndex(0.49, 3)).toBe(1);
    expect(nearestIndex(-1, 3)).toBe(0);
    expect(nearestIndex(2, 3)).toBe(2);
    expect(nearestIndex(0.7, 1)).toBe(0);
  });
});

describe("labelIndices", () => {
  it("keeps the first and the last label", () => {
    expect(labelIndices(30, 4)).toEqual([0, 10, 19, 29]);
    expect(labelIndices(3, 4)).toEqual([0, 1, 2]);
    expect(labelIndices(0, 4)).toEqual([]);
  });
});

describe("shortDate", () => {
  it("shows day and month", () => {
    expect(shortDate("2026-12-24")).toBe("24/12");
  });
});
