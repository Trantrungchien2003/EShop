import { describe, expect, it } from "vitest";

import {
  getLeadIndex,
  getNextStep,
  shouldAutoplaySaleStrip,
  type SaleStripAutoplayState,
} from "./sale-strip-autoplay";

const idle: SaleStripAutoplayState = {
  overflows: true,
  isHovered: false,
  hasFocus: false,
  isPageHidden: false,
};

describe("shouldAutoplaySaleStrip", () => {
  it("moves while products are out of sight and nobody uses it", () => {
    expect(shouldAutoplaySaleStrip(idle)).toBe(true);
  });

  it.each([
    ["every product in sight", { overflows: false }],
    ["the pointer", { isHovered: true }],
    ["keyboard focus", { hasFocus: true }],
    ["a background tab", { isPageHidden: true }],
  ] as const)("stops for %s", (_, change) => {
    expect(shouldAutoplaySaleStrip({ ...idle, ...change })).toBe(false);
  });
});

describe("getLeadIndex", () => {
  it("counts the card at the left edge", () => {
    expect(getLeadIndex(0, 180, 8)).toBe(0);
    expect(getLeadIndex(370, 180, 8)).toBe(2);
  });

  it("treats a copy like its original", () => {
    expect(getLeadIndex(180 * 9, 180, 8)).toBe(1);
  });

  it("stays on the first card without a measured step", () => {
    expect(getLeadIndex(500, 0, 8)).toBe(0);
  });
});

describe("getNextStep", () => {
  it("slides one card on", () => {
    expect(getNextStep(180 * 3, 180, 8)).toEqual({ from: null, to: 4 });
  });

  it("jumps back from a copy before sliding on", () => {
    expect(getNextStep(180 * 8, 180, 8)).toEqual({ from: 0, to: 1 });
    expect(getNextStep(180 * 10, 180, 8)).toEqual({ from: 2, to: 3 });
  });
});
