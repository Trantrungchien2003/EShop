import { describe, expect, it } from "vitest";

import { parseChatMessageParts } from "./linkify";

describe("parseChatMessageParts", () => {
  it("returns an empty array for empty text", () => {
    expect(parseChatMessageParts("")).toEqual([]);
  });

  it("keeps plain text without internal paths untouched", () => {
    expect(
      parseChatMessageParts("Máy in Xprinter có bảo hành 12 tháng."),
    ).toEqual([
      { kind: "text", value: "Máy in Xprinter có bảo hành 12 tháng." },
    ]);
  });

  it("turns same-site /vi/ and /en/ paths into links and strips trailing punctuation", () => {
    expect(
      parseChatMessageParts(
        "Xem thêm tại /vi/policies/warranty. Hoặc /en/products/xprinter-q200, cảm ơn!",
      ),
    ).toEqual([
      { kind: "text", value: "Xem thêm tại " },
      {
        kind: "link",
        href: "/vi/policies/warranty",
        label: "/vi/policies/warranty",
      },
      { kind: "text", value: ". Hoặc " },
      {
        kind: "link",
        href: "/en/products/xprinter-q200",
        label: "/en/products/xprinter-q200",
      },
      { kind: "text", value: ", cảm ơn!" },
    ]);
  });

  it("preserves line breaks and query parameters on internal links", () => {
    expect(
      parseChatMessageParts(
        "Chi tiết:\n(/vi/quote-request?product=12)\n/en/search?q=pos",
      ),
    ).toEqual([
      { kind: "text", value: "Chi tiết:\n(" },
      {
        kind: "link",
        href: "/vi/quote-request?product=12",
        label: "/vi/quote-request?product=12",
      },
      { kind: "text", value: ")\n" },
      {
        kind: "link",
        href: "/en/search?q=pos",
        label: "/en/search?q=pos",
      },
    ]);
  });

  it("does not linkify external URLs or paths from other domains", () => {
    const text =
      "Đừng bấm https://example.com/vi/products/fake hoặc http://shop.test/en/about";
    expect(parseChatMessageParts(text)).toEqual([
      { kind: "text", value: text },
    ]);
  });

  it("does not linkify non-locale paths, empty locale roots, or traversal paths", () => {
    const text =
      "Check /admin/orders, /vi/., /vi/../admin, /en//double, and /fr/products/a";
    expect(parseChatMessageParts(text)).toEqual([
      { kind: "text", value: text },
    ]);
  });
});
