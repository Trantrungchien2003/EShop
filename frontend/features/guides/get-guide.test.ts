import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { GUIDE_SLUGS } from "@/lib/guides/guide-slugs";

import { getGuide } from "./get-guide";
import { GUIDES_EN } from "./guides-en";
import { GUIDES_VI } from "./guides-vi";

describe("installation guides", () => {
  it("keeps both languages in the same order with remote support last", () => {
    expect(GUIDE_SLUGS).toHaveLength(11);
    expect(GUIDE_SLUGS.at(-1)).toBe("ultraviewer");
    for (const guides of [GUIDES_VI, GUIDES_EN]) {
      expect(Object.values(guides).map((guide) => guide.slug)).toEqual(
        GUIDE_SLUGS,
      );
    }
  });
  it.each(GUIDE_SLUGS)(
    "keeps the translations and numbered illustrations aligned for %s",
    (slug) => {
      const vi = getGuide("vi", slug);
      const en = getGuide("en", slug);
      for (const key of ["steps", "needs", "tips"] as const) {
        expect(en[key]).toHaveLength(vi[key].length);
      }
      expect(en.notes?.length).toBe(vi.notes?.length);
      for (const guide of [vi, en]) {
        expect(guide.description.length).toBeLessThanOrEqual(160);
        expect(guide.slug).toBe(slug);
        guide.steps.forEach((step, index) => {
          expect(step.image).toBe(
            `/images/guides/${slug}/step-${index + 1}.svg`,
          );
          expect(step.imageAlt.trim()).not.toBe("");
          expect(step.text.split("\n").length).toBeLessThanOrEqual(3);
        });
      }
    },
  );
  it("has every referenced illustration in public", () => {
    const missing = new Set<string>();
    for (const guides of [GUIDES_VI, GUIDES_EN]) {
      for (const guide of Object.values(guides)) {
        for (const step of guide.steps) {
          if (!existsSync(join("public", step.image))) missing.add(step.image);
        }
      }
    }
    expect([...missing]).toEqual([]);
  });
});
