import { describe, expect, it } from "vitest";

import {
  RESERVED_SLUG_ERROR,
  readProductFieldErrors,
  readSlugError,
} from "./product-errors";

describe("readSlugError", () => {
  it("shows the refused slug under its own language only", () => {
    const { fields } = readProductFieldErrors(
      { "en.slug": ["This address is reserved for the shop."] },
      { isNew: true, tracksSerials: false },
    );
    expect(readSlugError(fields, "en")).toBe(RESERVED_SLUG_ERROR);
    expect(readSlugError(fields, "vi")).toBeUndefined();
  });

  it("reads the key whatever its case", () => {
    expect(readSlugError(["vi.Slug"], "vi")).toBe(RESERVED_SLUG_ERROR);
    expect(readSlugError(["vi.name"], "vi")).toBeUndefined();
  });
});

describe("readProductFieldErrors", () => {
  it("keeps the tier row and normalizes JSON and validation fields", () => {
    expect(
      readProductFieldErrors(
        {
          "ResellerPrices[1].Price": ["invalid"],
          "priceTiers[0].price": ["invalid"],
          "PriceTiers[2].MinQuantity": ["invalid"],
          "$.priceTiers[1].currencyCode": ["invalid"],
        },
        { isNew: false, tracksSerials: false },
      ).fields,
    ).toEqual([
      "resellerPrices[1].price",
      "priceTiers[0].price",
      "priceTiers[2].minQuantity",
      "priceTiers[1].currencyCode",
    ]);
  });
  it("maps tracksSerials error for new and existing products", () => {
    const onNew = readProductFieldErrors(
      { tracksSerials: ["Stock must be 0"] },
      { isNew: true, tracksSerials: true },
    );
    expect(onNew.tracksSerials).toContain("tồn kho ban đầu bằng 0");
    expect(onNew.stock).toBeNull();

    const onEdit = readProductFieldErrors(
      { TracksSerials: ["Cannot toggle"] },
      { isNew: false, tracksSerials: true },
    );
    expect(onEdit.tracksSerials).toContain("đơn hàng đã xác nhận");
    expect(onEdit.fields).toContain("tracksSerials");
  });

  it("maps stock error for serial-tracked and normal products", () => {
    const tracked = readProductFieldErrors(
      { stock: ["Use stock page"] },
      { isNew: false, tracksSerials: true },
    );
    expect(tracked.stock).toContain("Kho hàng");

    const normal = readProductFieldErrors(
      { Stock: ["Out of range"] },
      { isNew: false, tracksSerials: false },
    );
    expect(normal.stock).toContain("0 đến 1.000.000");
  });

  it("preserves other normalized field keys such as specs and videoUrl", () => {
    const result = readProductFieldErrors(
      {
        VideoUrl: ["Invalid"],
        "specs.connectivity": ["Too many"],
      },
      { isNew: false, tracksSerials: false },
    );
    expect(result.fields).toEqual(["videoUrl", "specs.connectivity"]);
    expect(result.tracksSerials).toBeNull();
    expect(result.stock).toBeNull();
  });
});
