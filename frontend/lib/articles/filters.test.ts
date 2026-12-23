import { it, expect } from "vitest";
import { readArticleFilters, toQueryString } from "./filters";
it("drops repeated, unknown and out-of-range filters", () => {
  expect(
    readArticleFilters({ kind: ["news"], status: "admin", page: "100000" }),
  ).toEqual({ kind: "", status: "", page: 1 });
  expect(
    toQueryString(
      readArticleFilters({ kind: "guide", status: "hidden", page: "2" }),
    ),
  ).toBe("?kind=guide&status=hidden&page=2");
});
