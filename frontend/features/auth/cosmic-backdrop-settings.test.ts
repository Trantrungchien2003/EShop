import { describe, expect, it } from "vitest";

import {
  EFFECTS_STORAGE_KEY,
  getPreferenceAfterToggle,
  getStarCount,
  shouldAnimate,
} from "./cosmic-backdrop-settings";

describe("cosmic-backdrop-settings", () => {
  it("uses the expected storage key", () => {
    expect(EFFECTS_STORAGE_KEY).toBe("admin-sign-in-effects");
  });

  describe("getStarCount", () => {
    it("scales proportionally at roughly one star per 9000 px²", () => {
      expect(getStarCount(1440, 900)).toBe(144);
      expect(getStarCount(1280, 720)).toBe(102);
    });

    it("clamps small and invalid viewports to the minimum of 60", () => {
      expect(getStarCount(375, 667)).toBe(60);
      expect(getStarCount(900, 600)).toBe(60);
      expect(getStarCount(900, 610)).toBe(61);
      expect(getStarCount(0, 800)).toBe(60);
      expect(getStarCount(-100, 500)).toBe(60);
      expect(getStarCount(Number.NaN, 500)).toBe(60);
    });

    it("clamps large viewports to the maximum of 220", () => {
      expect(getStarCount(1800, 1095)).toBe(219);
      expect(getStarCount(1800, 1100)).toBe(220);
      expect(getStarCount(1920, 1080)).toBe(220);
      expect(getStarCount(2560, 1440)).toBe(220);
    });
  });

  describe("shouldAnimate", () => {
    it("returns true when saved preference is on, regardless of reduced motion", () => {
      expect(shouldAnimate("on", false)).toBe(true);
      expect(shouldAnimate("on", true)).toBe(true);
    });

    it("returns false when saved preference is off, regardless of reduced motion", () => {
      expect(shouldAnimate("off", false)).toBe(false);
      expect(shouldAnimate("off", true)).toBe(false);
    });

    it("follows the system reduced-motion setting when no valid preference is saved", () => {
      expect(shouldAnimate(null, false)).toBe(true);
      expect(shouldAnimate(null, true)).toBe(false);
      expect(shouldAnimate("", false)).toBe(true);
      expect(shouldAnimate("invalid", true)).toBe(false);
    });
  });

  describe("getPreferenceAfterToggle", () => {
    it("remembers turning the effects off", () => {
      expect(getPreferenceAfterToggle(true, false)).toBe("off");
      expect(getPreferenceAfterToggle(true, true)).toBe("off");
    });

    it("remembers turning the effects on against reduced motion", () => {
      expect(getPreferenceAfterToggle(false, true)).toBe("on");
    });

    it("forgets the choice when turning on without reduced motion, so a later reduced-motion setting still applies", () => {
      expect(getPreferenceAfterToggle(false, false)).toBeNull();
      expect(shouldAnimate(null, false)).toBe(true);
      expect(shouldAnimate(null, true)).toBe(false);
    });
  });
});
