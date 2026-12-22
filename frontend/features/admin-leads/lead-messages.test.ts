import { describe, expect, it } from "vitest";

import {
  LEAD_OUTDATED_MESSAGE,
  readLeadOrderErrors,
  readLeadUpdateErrors,
} from "./lead-messages";

describe("readLeadUpdateErrors", () => {
  it("maps 412 outdated and 400 field errors", () => {
    expect(readLeadUpdateErrors({ status: "outdated" })).toEqual({
      general: `${LEAD_OUTDATED_MESSAGE}.`,
      outdated: true,
      fields: {},
    });

    const invalid = readLeadUpdateErrors({
      status: "invalid",
      errors: {
        status: ["Cannot change converted lead status"],
        assignedToId: ["Locked account"],
        staffNote: ["Too long"],
      },
    });
    expect(invalid.outdated).toBe(false);
    expect(invalid.fields.status).toBeTruthy();
    expect(invalid.fields.assignedToId).toBeTruthy();
    expect(invalid.fields.staffNote).toBeTruthy();
  });
});

describe("readLeadOrderErrors", () => {
  it("maps 409 alreadyConverted and 412 outdated", () => {
    const converted = readLeadOrderErrors({ status: "alreadyConverted" });
    expect(converted.alreadyConverted).toBe(true);
    expect(converted.general).toContain("đơn hàng");

    const outdated = readLeadOrderErrors({ status: "outdated" });
    expect(outdated.outdated).toBe(true);
    expect(outdated.general).toBe(`${LEAD_OUTDATED_MESSAGE}.`);
  });

  it("maps indexed item errors such as items[0].unitPrice and items[1].productId", () => {
    const mapped = readLeadOrderErrors({
      status: "invalid",
      errors: {
        "items[0].unitPrice": ["Required for quote-only product"],
        "items[1].productId": ["Hidden product"],
        phone: ["Invalid phone"],
      },
    });

    expect(mapped.fields.phone).toBeTruthy();
    expect(mapped.fields.lineErrors[0]?.unitPrice).toBeTruthy();
    expect(mapped.fields.lineErrors[1]?.productId).toBeTruthy();
  });
});
