import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { getCategoryCutout, getCategoryIconName } from "./category-visuals";

describe("getCategoryIconName", () => {
  it.each([
    ["may-in-nhiet", "thermal-printers", "printer"],
    ["may-quet-ma-vach", "barcode-scanners", "scan-barcode"],
    ["may-pos-ban-hang", "pos-machines", "monitor-smartphone"],
    ["may-pos-cam-tay-va-pda", "handheld-pos-and-pda", "tablet-smartphone"],
    ["ngan-keo-dung-tien", "cash-drawers", "archive"],
    ["tai-nghe", "headphones", "headphones"],
    ["loa", "speakers", "speaker"],
    ["ban-phim", "keyboards", "keyboard"],
    ["chuot-may-tinh", "computer-mice", "mouse"],
    ["sac-pin-va-cap", "chargers-power-banks-and-cables", "battery-charging"],
  ])("maps %s and %s to %s", (vi, en, icon) => {
    expect(getCategoryIconName(vi)).toBe(icon);
    expect(getCategoryIconName(en)).toBe(icon);
  });

  it("matches whole words only and falls back to package", () => {
    expect(getCategoryIconName("phan-loai-khac")).toBe("package");
    expect(getCategoryIconName("accessories")).toBe("package");
    expect(getCategoryIconName("")).toBe("package");
  });
});

describe("getCategoryCutout", () => {
  it.each([
    ["thermal-printers", "/images/home/ocpp-80a.webp"],
    ["may-quet-ma-vach", "/images/home/ocbs-w289.webp"],
    ["pos-machines", "/images/home/pos-1528.webp"],
    ["ngan-keo-dung-tien", "/images/home/ecd-410g.webp"],
    ["tai-nghe", "/images/home/ach-h70.webp"],
    ["speakers", "/images/home/ach-p60.webp"],
    ["ban-phim", "/images/home/ach-k87.webp"],
    ["computer-mice", "/images/home/ach-m90.webp"],
    ["sac-pin-va-cap", "/images/home/ach-b10.webp"],
  ])("returns existing cut-out art for %s", (slug, src) => {
    expect(getCategoryCutout(["unknown", slug])?.src).toBe(src);
    expect(existsSync(join("public", src))).toBe(true);
  });

  it("returns null for handheld POS and unknown categories", () => {
    expect(
      getCategoryCutout(["handheld-pos-and-pda", "may-pos-cam-tay-va-pda"]),
    ).toBeNull();
    expect(getCategoryCutout(["other"])).toBeNull();
  });
});
