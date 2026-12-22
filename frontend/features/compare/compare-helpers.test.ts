import { describe, expect, it } from "vitest";

import type { CompareProduct } from "@/lib/compare/compare-api";

import {
  areAllRowValuesEqual,
  buildCompareAttributeRows,
  buildCompareSpecRows,
  filterCompareRows,
} from "./compare-helpers";

function makeProduct(overrides: Partial<CompareProduct>): CompareProduct {
  return {
    id: 1,
    sku: "SKU-1",
    name: "Printer A",
    slug: "printer-a",
    imageUrl: null,
    brand: "Xprinter",
    categoryId: 1,
    categoryName: "Receipt printers",
    priceVnd: 1_200_000,
    priceUsd: 49,
    isQuoteOnly: false,
    sale: null,
    inStock: true,
    warrantyMonths: 12,
    specs: {},
    ...overrides,
  };
}

describe("areAllRowValuesEqual", () => {
  it("treats single-item rows and matching values as equal", () => {
    expect(areAllRowValuesEqual(["USB"])).toBe(true);
    expect(areAllRowValuesEqual(["USB", "USB"])).toBe(true);
    expect(areAllRowValuesEqual([null, null])).toBe(true);
    expect(areAllRowValuesEqual(["USB", "LAN"])).toBe(false);
    expect(areAllRowValuesEqual(["USB", null])).toBe(false);
  });
});

describe("buildCompareAttributeRows", () => {
  const labels = {
    availability: "Availability",
    inStock: "In stock",
    outOfStock: "Out of stock",
    brand: "Brand",
    category: "Category",
    warranty: "Warranty",
    warrantyMonths: "{months} months",
  };

  it("marks differing and matching attributes accurately", () => {
    const products = [
      makeProduct({
        id: 1,
        brand: "Xprinter",
        inStock: true,
        warrantyMonths: 12,
      }),
      makeProduct({
        id: 2,
        brand: "Xprinter",
        inStock: false,
        categoryName: null,
        warrantyMonths: 24,
      }),
    ];

    const rows = buildCompareAttributeRows(products, labels);
    expect(rows).toEqual([
      {
        key: "availability",
        label: "Availability",
        values: ["In stock", "Out of stock"],
        isDifferent: true,
        kind: "availability",
      },
      {
        key: "brand",
        label: "Brand",
        values: ["Xprinter", "Xprinter"],
        isDifferent: false,
        kind: "text",
      },
      {
        key: "category",
        label: "Category",
        values: ["Receipt printers", null],
        isDifferent: true,
        kind: "text",
      },
      {
        key: "warranty",
        label: "Warranty",
        values: ["12 months", "24 months"],
        isDifferent: true,
        kind: "text",
      },
    ]);
  });
});

describe("buildCompareSpecRows and filterCompareRows", () => {
  const specLabels = {
    connectivity: "Connectivity",
    paperWidth: "Paper width",
    printMethod: "Print method",
    weight: "Weight",
  };
  const specValues = {
    directThermal: "Direct thermal",
    thermalTransfer: "Thermal transfer",
  };

  it("includes any spec present on at least one product and translates value codes", () => {
    const products = [
      makeProduct({
        id: 1,
        specs: {
          connectivity: ["USB", "LAN"],
          printMethod: ["directThermal"],
          unknownKey: ["Ignored"],
        },
      }),
      makeProduct({
        id: 2,
        specs: {
          connectivity: ["USB", "LAN"],
          printMethod: ["thermalTransfer"],
          weight: ["1.2 kg"],
        },
      }),
    ];

    const rows = buildCompareSpecRows(products, specLabels, specValues);
    expect(rows).toEqual([
      {
        key: "connectivity",
        label: "Connectivity",
        values: ["USB, LAN", "USB, LAN"],
        isDifferent: false,
        kind: "text",
      },
      {
        key: "printMethod",
        label: "Print method",
        values: ["Direct thermal", "Thermal transfer"],
        isDifferent: true,
        kind: "text",
      },
      {
        key: "weight",
        label: "Weight",
        values: [null, "1.2 kg"],
        isDifferent: true,
        kind: "text",
      },
    ]);

    expect(filterCompareRows(rows, true, 2).map((row) => row.key)).toEqual([
      "printMethod",
      "weight",
    ]);
    expect(filterCompareRows(rows, false, 2)).toHaveLength(3);
    expect(filterCompareRows(rows, true, 1)).toHaveLength(3);
  });
});
