import { expect, it } from "vitest";
import { readReviewFilters, toQueryString } from "./review-filters";
it("ignores invalid or repeated review filters", () => {
  expect(
    readReviewFilters({
      status: "other",
      rating: "6",
      page: "-1",
      search: ["x"],
    }),
  ).toEqual({ status: "", rating: "", page: 1, search: "" });
  expect(
    toQueryString(readReviewFilters({ rating: ["1", "2"], page: "100001" })),
  ).toBe("");
});
it("keeps review filters when paging", () => {
  const filters = readReviewFilters({
    search: "  An & Co ",
    rating: "5",
    status: "hidden",
    page: "32",
  });
  expect(toQueryString(filters)).toBe(
    "?search=An+%26+Co&status=hidden&rating=5&page=32",
  );
});
