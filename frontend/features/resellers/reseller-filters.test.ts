import { expect, it } from "vitest";
import { readResellerFilters, toQueryString } from "./reseller-filters";
it("keeps a trimmed search across pages and ignores malformed pages", () => {
  const filters = readResellerFilters({
    search: " a+b@example.com ",
    page: "-1",
  });
  expect(filters.page).toBe(1);
  expect(toQueryString({ ...filters, page: 2 })).toBe(
    "?search=a%2Bb%40example.com&page=2",
  );
});
