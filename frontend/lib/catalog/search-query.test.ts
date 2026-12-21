import { describe, expect, it } from "vitest";

import { MAX_SEARCH_LENGTH, readSearchQuery } from "./search-query";

describe("readSearchQuery", () => {
  it("trims and collapses inner spaces", () => {
    expect(readSearchQuery({ q: "  máy   in \t nhiệt  " })).toBe(
      "máy in nhiệt",
    );
  });

  it("returns empty for missing, blank, or repeated q", () => {
    expect(readSearchQuery({})).toBe("");
    expect(readSearchQuery({ q: "   " })).toBe("");
    expect(readSearchQuery({ q: ["a", "b"] })).toBe("");
  });

  it("cuts values longer than 100 characters without trailing spaces", () => {
    const longQuery = `${"a".repeat(99)} bcdef`;
    const result = readSearchQuery({ q: longQuery });
    expect(result).toBe("a".repeat(99));
    expect(result.length).toBeLessThanOrEqual(MAX_SEARCH_LENGTH);

    const exactLong = "x".repeat(120);
    expect(readSearchQuery({ q: exactLong })).toBe("x".repeat(100));
  });
});
