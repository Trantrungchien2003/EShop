import { describe, expect, it } from "vitest";

import { getGuideSlugForCategory } from "./guide-slugs";

describe("getGuideSlugForCategory", () => {
  it.each([
    ["may-in-nhiet", "thermal-printers", "printer-setup"],
    ["may-quet-ma-vach", "barcode-scanners", "barcode-scanner-setup"],
    ["may-pos-ban-hang", "pos-machines", "pos-terminal-setup"],
    ["may-pos-cam-tay-va-pda", "handheld-pos-and-pda", "handheld-pos-setup"],
    ["ngan-keo-dung-tien", "cash-drawers", "cash-drawer-setup"],
    ["tai-nghe", "headphones", "headphones-setup"],
    ["loa", "speakers", "speaker-setup"],
    ["ban-phim", "keyboards", "keyboard-setup"],
    ["chuot-may-tinh", "computer-mice", "mouse-setup"],
    ["sac-pin-va-cap", "chargers-power-banks-and-cables", "safe-charging"],
  ])("matches %s or %s to %s", (vi, en, expected) => {
    expect(getGuideSlugForCategory([vi])).toBe(expected);
    expect(getGuideSlugForCategory([en])).toBe(expected);
    expect(getGuideSlugForCategory(["unknown", en])).toBe(expected);
  });
  it("omits guides for missing and unsupported categories", () => {
    expect(getGuideSlugForCategory([])).toBeNull();
    expect(getGuideSlugForCategory(["phu-kien-khac"])).toBeNull();
  });
});
