import { it, expect } from "vitest";
import { parseArticleBody, parseInline, isAllowedLink } from "./article-body";

it("groups lines and consecutive products, preserving leading spaces", () => {
  expect(
    parseArticleBody(
      "## A\r\n### B\n- one\n- two\n\n3. line\n4. item\ntext  \nnext\n\n[[product:A]] \n[[product:b]]\n![alt](/api/files/x)\n [[product:C]]",
    ),
  ).toEqual([
    { type: "h2", text: "A" },
    { type: "h3", text: "B" },
    { type: "ul", items: ["one", "two"] },
    { type: "ol", items: ["line", "item"] },
    { type: "p", text: "text\nnext" },
    { type: "products", skus: ["A", "b"] },
    { type: "image", alt: "alt", url: "/api/files/x" },
    { type: "p", text: " [[product:C]]" },
  ]);
});
it.each([
  "//evil.com",
  "javascript:alert(1)",
  "http://x",
  "mailto:x",
  "/vi/a b",
  "/\\evil",
  "https://",
])("leaves %s as plain text", (target) => {
  expect(isAllowedLink(target)).toBe(false);
  expect(parseInline("[x](" + target + ")")).toEqual([{ text: "x" }]);
});
it.each(["/vi/products/a", "https://example.com/a"])("allows %s", (href) => {
  expect(parseInline("**A** [x](" + href + ")")).toEqual([
    { text: "A", bold: true },
    { text: " " },
    { text: "x", href },
  ]);
});
