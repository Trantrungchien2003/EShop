import { describe, expect, it } from "vitest";

import { formatSpecValue, getVisibleSpecEntries } from "./specs";

describe("formatSpecValue", () => {
  const valueLabels = {
    directThermal: "Direct thermal",
    thermalTransfer: "Thermal transfer",
  };

  it("returns null for missing or empty values", () => {
    expect(formatSpecValue(undefined, valueLabels)).toBeNull();
    expect(formatSpecValue([], valueLabels)).toBeNull();
    expect(formatSpecValue(["  ", "\t"], valueLabels)).toBeNull();
  });

  it("trims values, maps known codes, and joins with commas", () => {
    expect(
      formatSpecValue(
        [" directThermal ", "", "USB", "thermalTransfer"],
        valueLabels,
      ),
    ).toBe("Direct thermal, USB, Thermal transfer");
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

  it("follows dictionary label order and ignores unknown or empty keys", () => {
    expect(
      getVisibleSpecEntries(
        {
          weight: ["320g"],
          unknownKey: ["Hidden"],
          connectivity: ["USB", "LAN", " "],
          paperWidth: [],
          printMethod: ["directThermal"],
        },
        labels,
        valueLabels,
      ),
    ).toEqual([
      { key: "connectivity", label: "Connectivity", value: "USB, LAN" },
      { key: "weight", label: "Weight", value: "320g" },
      { key: "printMethod", label: "Print method", value: "Direct thermal" },
    ]);
  });
});
