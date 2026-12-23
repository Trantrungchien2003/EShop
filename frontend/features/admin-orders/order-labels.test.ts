import { describe, expect, it } from "vitest";

import { formatOrderItemWarranty } from "./order-labels";

describe("formatOrderItemWarranty", () => {
  it("formats positive warranty months and zero-month warranty", () => {
    expect(formatOrderItemWarranty(12)).toBe("Bảo hành: 12 tháng");
    expect(formatOrderItemWarranty(1)).toBe("Bảo hành: 1 tháng");
    expect(formatOrderItemWarranty(0)).toBe("Không bảo hành");
    expect(formatOrderItemWarranty(-1)).toBe("Không bảo hành");
  });
});
