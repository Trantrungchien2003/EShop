import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import en from "./dictionaries/en.json";
import vi from "./dictionaries/vi.json";

describe("dictionary spec labels", () => {
  it("defines non-empty labels in both languages for exactly the keys in SpecKeys.cs", () => {
    const source = readFileSync(
      new URL(
        "../../../backend/Shop.Domain/Products/SpecKeys.cs",
        import.meta.url,
      ),
      "utf8",
    );
    const specKeys = [...source.matchAll(/^\s+"(\w+)",\r?$/gm)]
      .map(([, key]) => key)
      .sort();

    expect(specKeys.length).toBeGreaterThan(0);
    expect(Object.keys(vi.specs).sort()).toEqual(specKeys);
    expect(Object.keys(en.specs).sort()).toEqual(specKeys);

    for (const key of specKeys) {
      expect(
        vi.specs[key as keyof typeof vi.specs].trim().length,
      ).toBeGreaterThan(0);
      expect(
        en.specs[key as keyof typeof en.specs].trim().length,
      ).toBeGreaterThan(0);
    }
  });
});

function collectObjectKeyPaths(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return [];
  }
  const paths: string[] = [];
  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key;
    paths.push(path);
    paths.push(...collectObjectKeyPaths(child, path));
  }
  return paths.sort();
}

describe("dictionary key parity", () => {
  it("keeps vi.json and en.json keys identical", () => {
    expect(collectObjectKeyPaths(en)).toEqual(collectObjectKeyPaths(vi));
  });
});
