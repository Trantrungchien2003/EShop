import { describe, expect, it } from "vitest";

import {
  formatTemplate,
  getVisibleSpecEntries,
  parseCompatibilityLines,
  parseQuantityInput,
  stepQuantity,
  truncateMetaDescription,
} from "./product-detail-helpers";

describe("truncateMetaDescription", () => {
  it("returns undefined for empty or whitespace-only descriptions", () => {
    expect(truncateMetaDescription("")).toBeUndefined();
    expect(truncateMetaDescription("   \n\t  ")).toBeUndefined();
  });

  it("normalizes newlines and repeated spaces onto one line", () => {
    expect(truncateMetaDescription("Line 1\n\n  Line   2\tLine 3")).toBe(
      "Line 1 Line 2 Line 3",
    );
  });

  it("keeps descriptions within 155 characters unchanged", () => {
    const text = "A".repeat(155);
    expect(truncateMetaDescription(text)).toBe(text);
  });

  it("cuts long descriptions at a word boundary within 155 characters", () => {
    const text =
      "OCOM OCBS-2087 is a corded handheld barcode scanner that reads 1D and 2D codes over USB. It fits retail shops, supermarkets, cafes, and busy checkout counters across the country.";
    const result = truncateMetaDescription(text);

    expect(result).toBeDefined();
    expect(result!.length).toBeLessThanOrEqual(155);
    expect(result!.endsWith("…")).toBe(true);
    expect(result).not.toContain("\n");
    // Does not cut inside a word.
    const withoutEllipsis = result!.slice(0, -1);
    expect(text.startsWith(`${withoutEllipsis} `)).toBe(true);
  });

  it("handles a single long word without spaces", () => {
    const result = truncateMetaDescription("x".repeat(200), 20);
    expect(result).toBe(`${"x".repeat(19)}…`);
    expect(result!.length).toBe(20);
  });
});

describe("getVisibleSpecEntries", () => {
  const labels = {
    connectivity: "Connectivity",
    paperWidth: "Paper width",
    weight: "Weight",
    printMethod: "Print method",
  };
  const valueLabels = { directThermal: "Direct thermal" };

  it("joins multiple values, skips unknown keys and empty entries, and follows label order", () => {
    const rows = getVisibleSpecEntries(
      {
        weight: ["320g"],
        unknownKey: ["Secret"],
        connectivity: ["USB", "LAN", "  "],
        paperWidth: [],
        printMethod: ["directThermal", "inkjet"],
      },
      labels,
      valueLabels,
    );

    expect(rows).toEqual([
      { key: "connectivity", label: "Connectivity", value: "USB, LAN" },
      { key: "weight", label: "Weight", value: "320g" },
      {
        key: "printMethod",
        label: "Print method",
        value: "Direct thermal, inkjet",
      },
    ]);
  });
});

describe("quantity helpers", () => {
  it("corrects typed values into 1..99", () => {
    expect(parseQuantityInput("")).toBe(1);
    expect(parseQuantityInput("abc")).toBe(1);
    expect(parseQuantityInput("0")).toBe(1);
    expect(parseQuantityInput("-3")).toBe(1);
    expect(parseQuantityInput("05")).toBe(5);
    expect(parseQuantityInput("42")).toBe(42);
    expect(parseQuantityInput("150")).toBe(99);
  });

  it("steps quantities within 1..99", () => {
    expect(stepQuantity(1, -1)).toBe(1);
    expect(stepQuantity(2, -1)).toBe(1);
    expect(stepQuantity(5, 1)).toBe(6);
    expect(stepQuantity(99, 1)).toBe(99);
  });
});

describe("parseCompatibilityLines", () => {
  it("returns an empty list for empty or whitespace-only text", () => {
    expect(parseCompatibilityLines("")).toEqual([]);
    expect(parseCompatibilityLines("   \n\r\n\t  ")).toEqual([]);
  });

  it("splits LF and CRLF lines, trims whitespace, and skips blank lines", () => {
    expect(
      parseCompatibilityLines(
        "  Windows 10 / 11 \r\n\r\n  KiotViet\n  \nAndroid POS  ",
      ),
    ).toEqual(["Windows 10 / 11", "KiotViet", "Android POS"]);
  });
});

describe("formatTemplate", () => {
  it("replaces placeholders safely including dollar signs", () => {
    expect(formatTemplate("Save {amount}", { amount: "$12.50" })).toBe(
      "Save $12.50",
    );
    expect(formatTemplate("Ảnh {index}/{total}", { index: 2, total: 4 })).toBe(
      "Ảnh 2/4",
    );
  });
});
