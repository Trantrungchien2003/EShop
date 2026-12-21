import { describe, expect, it } from "vitest";

import { getSafeReturnUrl } from "./sign-in-url";

describe("getSafeReturnUrl", () => {
  it.each(["/admin", "/admin/orders", "/admin/orders?page=2&status=New"])(
    "keeps the admin page %s",
    (value) => {
      expect(getSafeReturnUrl(value)).toBe(value);
    },
  );

  it.each([
    ["nothing", undefined],
    ["a repeated parameter", ["/admin/orders", "/admin/leads"]],
    ["another site", "https://evil.test/admin"],
    ["another site without a protocol", "//evil.test/admin"],
    ["another site written with a backslash", "/\\evil.test/admin"],
    ["a script", "javascript:alert(1)//admin"],
    ["a customer page", "/vi/products"],
    ["a path that leaves the admin area", "/admin/../vi"],
    ["a similar path", "/administration"],
    ["the sign-in page", "/admin/sign-in?returnUrl=/admin"],
    ["an invalid address", "http://["],
  ])("ignores %s", (_, value) => {
    expect(getSafeReturnUrl(value)).toBe("/admin");
  });
});
