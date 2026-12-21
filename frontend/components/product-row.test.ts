import { describe, expect, it } from "vitest";

import { getCategoryRowItemVisibility } from "./product-row";

describe("getCategoryRowItemVisibility", () => {
  it("keeps the first three cards visible at all breakpoints", () => {
    expect(getCategoryRowItemVisibility(0)).toBe("grid");
    expect(getCategoryRowItemVisibility(1)).toBe("grid");
    expect(getCategoryRowItemVisibility(2)).toBe("grid");
  });

  it("hides the fourth card only at sm and shows the fifth only from xl", () => {
    expect(getCategoryRowItemVisibility(3)).toBe("grid sm:hidden lg:grid");
    expect(getCategoryRowItemVisibility(4)).toBe("hidden xl:grid");
  });
});
