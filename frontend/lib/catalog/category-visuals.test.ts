import { describe, expect, it } from "vitest";

import { getCategoryCutout, getCategoryIconName } from "./category-visuals";

describe("getCategoryIconName", () => {
  it("maps the five Vietnamese and English category slugs to their lucide icons", () => {
    expect(getCategoryIconName("may-in-nhiet")).toBe("printer");
    expect(getCategoryIconName("thermal-printers")).toBe("printer");

    expect(getCategoryIconName("may-quet-ma-vach")).toBe("scan-barcode");
    expect(getCategoryIconName("barcode-scanners")).toBe("scan-barcode");

    expect(getCategoryIconName("may-pos-ban-hang")).toBe("monitor-smartphone");
    expect(getCategoryIconName("pos-machines")).toBe("monitor-smartphone");

    expect(getCategoryIconName("may-pos-cam-tay-va-pda")).toBe(
      "tablet-smartphone",
    );
    expect(getCategoryIconName("handheld-pos-and-pda")).toBe(
      "tablet-smartphone",
    );

    expect(getCategoryIconName("ngan-keo-dung-tien")).toBe("archive");
    expect(getCategoryIconName("cash-drawers")).toBe("archive");
  });

  it("falls back to package for unknown slugs", () => {
    expect(getCategoryIconName("accessories")).toBe("package");
    expect(getCategoryIconName("")).toBe("package");
  });
});

describe("getCategoryCutout", () => {
  it("returns the matching fixed cut-out art for the four supported categories", () => {
    expect(getCategoryCutout(["thermal-printers"])?.src).toBe(
      "/images/home/ocpp-80a.webp",
    );
    expect(getCategoryCutout(["may-quet-ma-vach"])?.src).toBe(
      "/images/home/ocbs-w289.webp",
    );
    expect(getCategoryCutout(["pos-machines"])?.src).toBe(
      "/images/home/pos-1528.webp",
    );
    expect(getCategoryCutout(["ngan-keo-dung-tien"])?.src).toBe(
      "/images/home/ecd-410g.webp",
    );
  });

  it("returns null for handheld POS/PDA and unknown categories", () => {
    expect(
      getCategoryCutout(["handheld-pos-and-pda", "may-pos-cam-tay-va-pda"]),
    ).toBeNull();
    expect(getCategoryCutout(["other"])).toBeNull();
  });
});
