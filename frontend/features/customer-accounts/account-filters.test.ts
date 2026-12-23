import { expect, it } from "vitest";
import { readAccountFilters, toQueryString } from "./account-filters";
it("ignores repeated parameters, unknown statuses and unsafe pages", () => {
  expect(
    toQueryString(
      readAccountFilters({ search: ["a", "b"], status: "all", page: "1e5" }),
    ),
  ).toBe("");
  expect(
    readAccountFilters({
      status: ["locked"],
      page: "0",
      search: "a".repeat(102),
    }),
  ).toEqual({ status: "", page: 1, search: "a".repeat(100) });
});
it.each(["active", "locked"])(
  "preserves %s and encodes phone prefixes",
  (status) => {
    expect(
      toQueryString(
        readAccountFilters({ status, page: "2", search: " +84 90 " }),
      ),
    ).toBe(`?search=%2B84+90&status=${status}&page=2`);
  },
);
