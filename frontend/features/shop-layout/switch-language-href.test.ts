import { describe, expect, it } from "vitest";

import { GUIDE_SLUGS } from "@/lib/guides/guide-slugs";

import {
  getSwitchLanguageHref,
  type CategorySlugPair,
} from "./switch-language-href";

const CATEGORIES: CategorySlugPair[] = [
  { vi: "may-in-hoa-don", en: "receipt-printers" },
  { vi: "may-quet-ma-vach", en: "barcode-scanners" },
];

describe("getSwitchLanguageHref", () => {
  it("maps a Vietnamese category page to the English slug and keeps query string", () => {
    expect(
      getSwitchLanguageHref(
        "/vi/categories/may-in-hoa-don",
        "brand=2&sort=priceAsc",
        "vi",
        CATEGORIES,
      ),
    ).toBe("/en/categories/receipt-printers?brand=2&sort=priceAsc");
  });

  it("maps an English category page to the Vietnamese slug with leading question mark", () => {
    expect(
      getSwitchLanguageHref(
        "/en/categories/barcode-scanners",
        "?connectivity=USB&page=2",
        "en",
        CATEGORIES,
      ),
    ).toBe("/vi/categories/may-quet-ma-vach?connectivity=USB&page=2");
  });

  it("handles category pages without a query string or with a trailing slash", () => {
    expect(
      getSwitchLanguageHref(
        "/vi/categories/may-in-hoa-don/",
        "",
        "vi",
        CATEGORIES,
      ),
    ).toBe("/en/categories/receipt-printers");
  });

  it("falls back to the other language home page for unknown slugs", () => {
    expect(
      getSwitchLanguageHref(
        "/vi/categories/unknown-slug",
        "brand=1",
        "vi",
        CATEGORIES,
      ),
    ).toBe("/en");
  });

  it("keeps path and query string for search, on-sale, quote-request, cart, and checkout pages", () => {
    expect(
      getSwitchLanguageHref("/vi/search", "q=may+in&brand=2", "vi", CATEGORIES),
    ).toBe("/en/search?q=may+in&brand=2");
    expect(
      getSwitchLanguageHref("/en/search", "?q=printer", "en", CATEGORIES),
    ).toBe("/vi/search?q=printer");
    expect(getSwitchLanguageHref("/vi/search/", "", "vi", CATEGORIES)).toBe(
      "/en/search",
    );

    expect(
      getSwitchLanguageHref("/vi/on-sale", "sort=priceAsc", "vi", CATEGORIES),
    ).toBe("/en/on-sale?sort=priceAsc");
    expect(
      getSwitchLanguageHref("/en/on-sale/", "?page=2", "en", CATEGORIES),
    ).toBe("/vi/on-sale?page=2");
    expect(getSwitchLanguageHref("/vi/on-sale", "", "vi", CATEGORIES)).toBe(
      "/en/on-sale",
    );

    expect(
      getSwitchLanguageHref(
        "/vi/bundle-builder",
        "items=12x1",
        "vi",
        CATEGORIES,
      ),
    ).toBe("/en/bundle-builder?items=12x1");
    expect(
      getSwitchLanguageHref(
        "/en/bundle-builder/",
        "?items=12x1.15x2",
        "en",
        CATEGORIES,
      ),
    ).toBe("/vi/bundle-builder?items=12x1.15x2");
    expect(
      getSwitchLanguageHref("/vi/bundle-builder", "", "vi", CATEGORIES),
    ).toBe("/en/bundle-builder");

    expect(
      getSwitchLanguageHref("/vi/compare", "ids=12.15.3", "vi", CATEGORIES),
    ).toBe("/en/compare?ids=12.15.3");
    expect(
      getSwitchLanguageHref("/en/compare/", "?ids=4.7", "en", CATEGORIES),
    ).toBe("/vi/compare?ids=4.7");
    expect(getSwitchLanguageHref("/vi/compare", "", "vi", CATEGORIES)).toBe(
      "/en/compare",
    );

    expect(
      getSwitchLanguageHref(
        "/vi/quote-request",
        "product=12",
        "vi",
        CATEGORIES,
      ),
    ).toBe("/en/quote-request?product=12");
    expect(
      getSwitchLanguageHref(
        "/en/quote-request/",
        "?product=5",
        "en",
        CATEGORIES,
      ),
    ).toBe("/vi/quote-request?product=5");
    expect(
      getSwitchLanguageHref("/vi/quote-request", "", "vi", CATEGORIES),
    ).toBe("/en/quote-request");

    expect(getSwitchLanguageHref("/vi/cart", "", "vi", CATEGORIES)).toBe(
      "/en/cart",
    );
    expect(
      getSwitchLanguageHref("/en/cart/", "?from=p", "en", CATEGORIES),
    ).toBe("/vi/cart?from=p");

    expect(getSwitchLanguageHref("/vi/checkout", "", "vi", CATEGORIES)).toBe(
      "/en/checkout",
    );
    expect(
      getSwitchLanguageHref("/en/checkout/", "?step=1", "en", CATEGORIES),
    ).toBe("/vi/checkout?step=1");

    expect(
      getSwitchLanguageHref("/vi/checkout/complete", "", "vi", CATEGORIES),
    ).toBe("/en/checkout/complete");
    expect(
      getSwitchLanguageHref("/en/checkout/complete/", "", "en", CATEGORIES),
    ).toBe("/vi/checkout/complete");

    expect(
      getSwitchLanguageHref(
        "/vi/payment-result",
        "vnp_TxnRef=123&vnp_ResponseCode=00",
        "vi",
        CATEGORIES,
      ),
    ).toBe("/en/payment-result?vnp_TxnRef=123&vnp_ResponseCode=00");
    expect(
      getSwitchLanguageHref(
        "/en/payment-result/",
        "?vnp_ResponseCode=24",
        "en",
        CATEGORIES,
      ),
    ).toBe("/vi/payment-result?vnp_ResponseCode=24");
    expect(
      getSwitchLanguageHref("/vi/payment-result", "", "vi", CATEGORIES),
    ).toBe("/en/payment-result");

    expect(
      getSwitchLanguageHref("/vi/order-tracking", "", "vi", CATEGORIES),
    ).toBe("/en/order-tracking");
    expect(
      getSwitchLanguageHref("/en/order-tracking/", "", "en", CATEGORIES),
    ).toBe("/vi/order-tracking");

    expect(
      getSwitchLanguageHref("/vi/warranty-check", "", "vi", CATEGORIES),
    ).toBe("/en/warranty-check");
    expect(
      getSwitchLanguageHref("/en/warranty-check/", "", "en", CATEGORIES),
    ).toBe("/vi/warranty-check");

    expect(
      getSwitchLanguageHref(
        "/vi/repair-request",
        "from=chat",
        "vi",
        CATEGORIES,
      ),
    ).toBe("/en/repair-request?from=chat");
    expect(
      getSwitchLanguageHref("/en/repair-request/", "", "en", CATEGORIES),
    ).toBe("/vi/repair-request");

    expect(
      getSwitchLanguageHref("/vi/repair-tracking", "", "vi", CATEGORIES),
    ).toBe("/en/repair-tracking");
    expect(
      getSwitchLanguageHref("/en/repair-tracking/", "", "en", CATEGORIES),
    ).toBe("/vi/repair-tracking");
  });

  it("keeps the account and sign-in pages, with the page to come back to", () => {
    expect(
      getSwitchLanguageHref(
        "/vi/sign-in",
        "returnUrl=%2Fvi%2Fcheckout",
        "vi",
        CATEGORIES,
      ),
    ).toBe("/en/sign-in?returnUrl=%2Fvi%2Fcheckout");
    for (const page of [
      "register",
      "forgot-password",
      "reset-password",
      "confirm-email",
      "account",
      "account/wishlist",
    ]) {
      expect(getSwitchLanguageHref(`/en/${page}`, "", "en", CATEGORIES)).toBe(
        `/vi/${page}`,
      );
    }
    expect(
      getSwitchLanguageHref(
        "/vi/account/orders/ES261221K7QF2",
        "",
        "vi",
        CATEGORIES,
      ),
    ).toBe("/en/account/orders/ES261221K7QF2");
    expect(
      getSwitchLanguageHref("/en/account/orders/", "", "en", CATEGORIES),
    ).toBe("/vi");
    expect(
      getSwitchLanguageHref("/en/account/orders/A/B", "", "en", CATEGORIES),
    ).toBe("/vi");
  });

  it("keeps paths for about, contact, guide and policy pages", () => {
    for (const subPath of [
      "/about",
      "/contact",
      "/guides",
      ...GUIDE_SLUGS.map((slug) => `/guides/${slug}`),
      "/policies/warranty",
      "/policies/returns",
      "/policies/shipping-payment",
      "/policies/privacy",
    ]) {
      expect(getSwitchLanguageHref(`/vi${subPath}`, "", "vi", CATEGORIES)).toBe(
        `/en${subPath}`,
      );
      expect(
        getSwitchLanguageHref(`/en${subPath}/`, "", "en", CATEGORIES),
      ).toBe(`/vi${subPath}`);
      expect(
        getSwitchLanguageHref(`/vi${subPath}/extra`, "", "vi", CATEGORIES),
      ).toBe("/en");
    }
  });

  it("maps product pages to the other language with the same slug and drops the query", () => {
    expect(
      getSwitchLanguageHref(
        "/vi/products/may-quet-ma-vach-ocbs-2087",
        "utm_source=home",
        "vi",
        CATEGORIES,
      ),
    ).toBe("/en/products/may-quet-ma-vach-ocbs-2087");
    expect(
      getSwitchLanguageHref(
        "/en/products/xprinter-q200/",
        "?ref=sale",
        "en",
        CATEGORIES,
      ),
    ).toBe("/vi/products/xprinter-q200");
    expect(
      getSwitchLanguageHref("/en/products/xprinter-q200", "", "en", CATEGORIES),
    ).toBe("/vi/products/xprinter-q200");
  });

  it("falls back to the other language home page for non-category routes", () => {
    expect(getSwitchLanguageHref("/vi", "", "vi", CATEGORIES)).toBe("/en");
    expect(getSwitchLanguageHref("/vi/products/", "", "vi", CATEGORIES)).toBe(
      "/en",
    );
    expect(
      getSwitchLanguageHref(
        "/en/products/xprinter-q200/extra",
        "",
        "en",
        CATEGORIES,
      ),
    ).toBe("/vi");
    expect(
      getSwitchLanguageHref("/vi/search/extra", "q=x", "vi", CATEGORIES),
    ).toBe("/en");
    expect(
      getSwitchLanguageHref("/vi/on-sale/extra", "", "vi", CATEGORIES),
    ).toBe("/en");
    expect(
      getSwitchLanguageHref("/vi/bundle-builder/extra", "", "vi", CATEGORIES),
    ).toBe("/en");
    expect(
      getSwitchLanguageHref("/vi/compare/extra", "ids=1.2", "vi", CATEGORIES),
    ).toBe("/en");
    expect(
      getSwitchLanguageHref("/en/account/wishlist/extra", "", "en", CATEGORIES),
    ).toBe("/vi");
    expect(
      getSwitchLanguageHref("/vi/quote-request/extra", "", "vi", CATEGORIES),
    ).toBe("/en");
    expect(getSwitchLanguageHref("/vi/cart/extra", "", "vi", CATEGORIES)).toBe(
      "/en",
    );
    expect(
      getSwitchLanguageHref("/en/checkout/extra", "", "en", CATEGORIES),
    ).toBe("/vi");
    expect(
      getSwitchLanguageHref(
        "/vi/checkout/complete/extra",
        "",
        "vi",
        CATEGORIES,
      ),
    ).toBe("/en");
    expect(
      getSwitchLanguageHref(
        "/vi/payment-result/extra",
        "vnp_ResponseCode=00",
        "vi",
        CATEGORIES,
      ),
    ).toBe("/en");
    expect(
      getSwitchLanguageHref("/en/order-tracking/extra", "", "en", CATEGORIES),
    ).toBe("/vi");
    expect(
      getSwitchLanguageHref("/vi/warranty-check/extra", "", "vi", CATEGORIES),
    ).toBe("/en");
    expect(
      getSwitchLanguageHref("/vi/repair-request/extra", "", "vi", CATEGORIES),
    ).toBe("/en");
    expect(
      getSwitchLanguageHref("/en/repair-tracking/extra", "", "en", CATEGORIES),
    ).toBe("/vi");
    expect(
      getSwitchLanguageHref(
        "/vi/categories/may-in-hoa-don/extra",
        "",
        "vi",
        CATEGORIES,
      ),
    ).toBe("/en");
  });
});
it("keeps article list filters and forwards a detail slug without query", () => {
  expect(
    getSwitchLanguageHref("/vi/articles", "kind=news&page=2", "vi", []),
  ).toBe("/en/articles?kind=news&page=2");
  expect(getSwitchLanguageHref("/en/articles/sample", "page=2", "en", [])).toBe(
    "/vi/articles/sample",
  );
});
