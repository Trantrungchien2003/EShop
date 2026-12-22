import { describe, expect, it } from "vitest";

import {
  readCompareIdsParam,
  removeCompareId,
  writeCompareIdsParam,
} from "./compare-ids";

describe("readCompareIdsParam", () => {
  it("reads dot-separated product ids in order", () => {
    expect(readCompareIdsParam("12.15.3")).toEqual([12, 15, 3]);
  });

  it("ignores broken, zero, negative, oversized or repeated tokens and caps at 4", () => {
    expect(
      readCompareIdsParam("12.abc.0.-5.012.12.15..3.9.20.9999999999"),
    ).toEqual([12, 15, 3, 9]);
  });

  it("returns an empty list for missing, empty or array values", () => {
    expect(readCompareIdsParam(undefined)).toEqual([]);
    expect(readCompareIdsParam(null)).toEqual([]);
    expect(readCompareIdsParam("")).toEqual([]);
    expect(readCompareIdsParam(["12", "15"])).toEqual([]);
  });
});

describe("writeCompareIdsParam", () => {
  it("writes what readCompareIdsParam reads and ignores invalid or excess ids", () => {
    expect(writeCompareIdsParam([12, 15, 3])).toBe("12.15.3");
    expect(readCompareIdsParam(writeCompareIdsParam([4, 9, 2]))).toEqual([
      4, 9, 2,
    ]);
    expect(writeCompareIdsParam([0, -1, 5, 5, 6, 7, 8, 9])).toBe("5.6.7.8");
    expect(writeCompareIdsParam([])).toBe("");
  });
});

describe("removeCompareId", () => {
  it("removes the given id without mutating the rest", () => {
    expect(removeCompareId([12, 15, 3], 15)).toEqual([12, 3]);
    expect(removeCompareId([12], 12)).toEqual([]);
  });
});
