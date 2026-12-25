import { describe, expect, it } from "vitest";

import {
  getSafeReturnUrl,
  getSignInHref,
  getWishlistHref,
} from "./account-paths";

describe("getWishlistHref", () => {
  it("builds the locale-specific wishlist path", () => {
    expect(getWishlistHref("vi")).toBe("/vi/account/wishlist");
    expect(getWishlistHref("en")).toBe("/en/account/wishlist");
  });
});

describe("getSafeReturnUrl", () => {
  it.each([
    ["/vi/checkout", "/vi/checkout"],
    [
      "/en/categories/thermal-printers?brand=ocom",
      "/en/categories/thermal-printers?brand=ocom",
    ],
    ["/vi", "/vi"],
    ["/en/account/orders/ES261221K7QF2", "/en/account/orders/ES261221K7QF2"],
  ])("keeps the shop page %s", (value, expected) => {
    expect(getSafeReturnUrl(value, "vi")).toBe(expected);
  });

  it.each([
    [undefined],
    [""],
    [42],
    ["https://evil.example/vi"],
    ["//evil.example/vi"],
    ["/\\evil.example/vi"],
    ["javascript:alert(1)"],
    ["/admin"],
    ["/vi/../admin"],
    ["/fr/checkout"],
    ["/vi/sign-in"],
    ["/en/register?returnUrl=/en/cart"],
    ["/vi/reset-password/"],
    ["/vi/confirm-email"],
  ])("sends %s to the account instead", (value) => {
    expect(getSafeReturnUrl(value, "en")).toBe("/en/account");
  });
});

describe("getSignInHref", () => {
  it("comes back to the given page", () => {
    expect(getSignInHref("vi", "sign-in", "/vi/checkout")).toBe(
      "/vi/sign-in?returnUrl=%2Fvi%2Fcheckout",
    );
  });

  it("leaves out a page that is not safe or is the account", () => {
    expect(getSignInHref("en", "register", "https://evil.example")).toBe(
      "/en/register",
    );
    expect(getSignInHref("en", "sign-in", "/en/account")).toBe("/en/sign-in");
    expect(getSignInHref("vi", "sign-in")).toBe("/vi/sign-in");
  });
});
