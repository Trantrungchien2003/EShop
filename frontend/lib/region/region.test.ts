import { describe, expect, it } from "vitest";

import { DEFAULT_REGION, getCurrency, isRegion, parseRegion } from "./region";

describe("isRegion", () => {
  it("accepts supported regions", () => {
    expect(isRegion("vn")).toBe(true);
    expect(isRegion("international")).toBe(true);
  });

  it("rejects unknown or empty values", () => {
    expect(isRegion(undefined)).toBe(false);
    expect(isRegion(null)).toBe(false);
    expect(isRegion("")).toBe(false);
    expect(isRegion("VN")).toBe(false);
    expect(isRegion("us")).toBe(false);
  });
});

describe("parseRegion", () => {
  it("returns the region when valid", () => {
    expect(parseRegion("vn")).toBe("vn");
    expect(parseRegion("international")).toBe("international");
  });

  it("defaults to vn when missing or invalid", () => {
    expect(parseRegion(undefined)).toBe(DEFAULT_REGION);
    expect(parseRegion(null)).toBe(DEFAULT_REGION);
    expect(parseRegion("")).toBe(DEFAULT_REGION);
    expect(parseRegion("VN")).toBe(DEFAULT_REGION);
    expect(parseRegion("eu")).toBe(DEFAULT_REGION);
  });
});

describe("getCurrency", () => {
  it("maps each delivery region to its currency", () => {
    expect(getCurrency("vn")).toBe("VND");
    expect(getCurrency("international")).toBe("USD");
  });
});
