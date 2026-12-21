import { readFileSync } from "node:fs";

import { expect, it } from "vitest";

import { SPEC_LABELS } from "./spec-labels";

it("has a label for exactly the keys that the API accepts", () => {
  const source = readFileSync(
    new URL(
      "../../../backend/Shop.Domain/Products/SpecKeys.cs",
      import.meta.url,
    ),
    "utf8",
  );
  const keys = [...source.matchAll(/^\s+"(\w+)",\r?$/gm)].map(([, key]) => key);

  expect(keys.length).toBeGreaterThan(0);
  expect(Object.keys(SPEC_LABELS).sort()).toEqual(keys.sort());
});

it("matches the Vietnamese import headers in the backend", () => {
  const source = readFileSync(
    new URL(
      "../../../backend/Shop.Application/ProductImports/SpecHeaders.cs",
      import.meta.url,
    ),
    "utf8",
  );
  const headers = Object.fromEntries(
    [...source.matchAll(/^\s+\["(\w+)"\] = "([^"]+)",\r?$/gm)].map(
      ([, key, label]) => [key, label],
    ),
  );

  expect(Object.keys(headers).length).toBeGreaterThan(0);
  expect(SPEC_LABELS).toEqual(headers);
});
