import { describe, expect, it } from "vitest";

import { createSlug, SLUG_MAX_LENGTH, SLUG_PATTERN } from "./slug";

const VALID_SLUG = new RegExp(`^(?:${SLUG_PATTERN})$`);

describe("createSlug", () => {
  it.each([
    ["Máy in nhiệt 80mm", "may-in-nhiet-80mm"],
    ["Đầu đọc mã vạch", "dau-doc-ma-vach"],
    ["Máy in,  tem   nhãn (USB/LAN)", "may-in-tem-nhan-usb-lan"],
    ["---  Máy in!!!  ---", "may-in"],
    ["!!!", ""],
  ])("turns %j into %j", (input, expected) => {
    const slug = createSlug(input);
    expect(slug).toBe(expected);
    if (slug !== "") {
      expect(slug).toMatch(VALID_SLUG);
    }
  });

  it("caps long text at 120 characters without a trailing hyphen", () => {
    const cases = [
      `${"a".repeat(SLUG_MAX_LENGTH - 1)} b`,
      "a".repeat(SLUG_MAX_LENGTH + 30),
      "may-in-".repeat(30),
    ];

    for (const input of cases) {
      const slug = createSlug(input);
      expect(slug.length).toBeLessThanOrEqual(SLUG_MAX_LENGTH);
      expect(slug.endsWith("-")).toBe(false);
      expect(slug).toMatch(VALID_SLUG);
    }
  });
});
