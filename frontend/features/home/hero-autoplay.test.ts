import { describe, expect, it } from "vitest";

import { shouldAutoplay, type HeroAutoplayState } from "./hero-autoplay";

const idle: HeroAutoplayState = {
  slideCount: 3,
  isStopped: false,
  isHovered: false,
  hasFocus: false,
  isPageHidden: false,
};

describe("shouldAutoplay", () => {
  it("moves on while nobody uses the banner", () => {
    expect(shouldAutoplay(idle)).toBe(true);
  });

  it("stays on a single slide", () => {
    expect(shouldAutoplay({ ...idle, slideCount: 1 })).toBe(false);
  });

  it.each([
    ["the pause button", { isStopped: true }],
    ["the pointer", { isHovered: true }],
    ["keyboard focus", { hasFocus: true }],
    ["a background tab", { isPageHidden: true }],
  ] as const)("stops for %s", (_, change) => {
    expect(shouldAutoplay({ ...idle, ...change })).toBe(false);
  });
});
