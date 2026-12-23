import { expect, it } from "vitest";
import { readQuestionFilters, toQueryString } from "./question-filters";
it("ignores invalid or repeated question filters", () => {
  expect(
    readQuestionFilters({
      status: "other",

      page: "-1",
      search: ["x"],
    }),
  ).toEqual({ status: "pending", page: 1, search: "" });
  expect(
    toQueryString(
      readQuestionFilters({ status: ["answered", "pending"], page: "100001" }),
    ),
  ).toBe("");
});
it("keeps question filters when paging", () => {
  const filters = readQuestionFilters({
    search: "  An & Co ",

    status: "answered",
    page: "32",
  });
  expect(toQueryString(filters)).toBe(
    "?search=An+%26+Co&status=answered&page=32",
  );
});
