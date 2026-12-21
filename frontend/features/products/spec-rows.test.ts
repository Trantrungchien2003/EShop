import { describe, expect, it } from "vitest";

import { toSpecRows, toSpecs } from "./spec-rows";

describe("toSpecRows", () => {
  it("returns an empty list for empty specs", () => {
    expect(toSpecRows({})).toEqual([]);
  });

  it("numbers rows from 1 and joins values with a comma and space", () => {
    expect(
      toSpecRows({
        connectivity: ["USB", "LAN", "Bluetooth"],
        paperWidth: ["80mm"],
      }),
    ).toEqual([
      { rowId: 1, key: "connectivity", values: "USB, LAN, Bluetooth" },
      { rowId: 2, key: "paperWidth", values: "80mm" },
    ]);
  });
});

describe("toSpecs", () => {
  it("splits on commas, trims, drops empties, and skips incomplete rows", () => {
    expect(
      toSpecs([
        {
          rowId: 1,
          key: "connectivity",
          values: " USB , , LAN,  Bluetooth , ",
        },
        { rowId: 2, key: "", values: "80mm" },
        { rowId: 3, key: "   ", values: "80mm" },
        { rowId: 4, key: "paperWidth", values: " , , " },
        { rowId: 5, key: "weight", values: "1.2 kg" },
      ]),
    ).toEqual({
      connectivity: ["USB", "LAN", "Bluetooth"],
      weight: ["1.2 kg"],
    });
  });

  it("round-trips with toSpecRows", () => {
    const specs = {
      connectivity: ["USB", "LAN"],
      screenSize: ["6.5"],
    };
    expect(toSpecs(toSpecRows(specs))).toEqual(specs);
  });
});
