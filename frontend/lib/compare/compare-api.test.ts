import { describe, expect, it } from "vitest";

import { buildCompareApiUrl } from "./compare-api";

describe("buildCompareApiUrl", () => {
  it("returns null when there are no valid product ids", () => {
    expect(buildCompareApiUrl([], "vi")).toBeNull();
    expect(buildCompareApiUrl([0, -2], "en")).toBeNull();
  });

  it("builds the compare API query string in order with at most 4 distinct ids", () => {
    expect(buildCompareApiUrl([12, 15, 3], "vi")).toBe(
      "/api/products/compare?language=vi&id=12&id=15&id=3",
    );
    expect(buildCompareApiUrl([12, 12, 15, 3, 8, 9], "en")).toBe(
      "/api/products/compare?language=en&id=12&id=15&id=3&id=8",
    );
  });
});
