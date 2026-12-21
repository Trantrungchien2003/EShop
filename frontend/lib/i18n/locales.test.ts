import { describe, expect, it } from "vitest";

import { hasLocale, pickLocale } from "./locales";

describe("pickLocale", () => {
  it.each([
    [null, "vi"],
    ["", "vi"],
    ["vi-VN,vi;q=0.9,en;q=0.8", "vi"],
    ["en-US,en;q=0.9", "en"],
    ["en;q=0.5, vi;q=0.9", "vi"],
    ["fr-FR,fr;q=0.9,vi;q=0.4", "vi"],
    ["vi;q=0, en;q=0.1", "en"],
    ["ja-JP,ja;q=0.9", "en"],
  ])("maps %j to %s", (acceptLanguage, expected) => {
    expect(pickLocale(acceptLanguage)).toBe(expected);
  });
});

describe("hasLocale", () => {
  it("accepts only supported locales", () => {
    expect(hasLocale("vi")).toBe(true);
    expect(hasLocale("en")).toBe(true);
    expect(hasLocale("fr")).toBe(false);
    expect(hasLocale(undefined)).toBe(false);
  });
});
