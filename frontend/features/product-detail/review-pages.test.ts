import { expect, it } from "vitest";
import { appendReviewPage } from "./review-pages";
it("skips overlapping reviews and stops at the last page", () => {
  const review = (id: number) => ({
    id,
    displayName: "An",
    rating: 4,
    comment: null,
    createdAt: "2026-12-22",
  });
  const second = appendReviewPage([4, 3], [], {
    page: 2,
    pageSize: 2,
    totalCount: 5,
    items: [review(3), review(2)],
  });
  expect(second).toEqual({ items: [review(2)], next: 3 });
  expect(
    appendReviewPage([4, 3], second.items, {
      page: 3,
      pageSize: 2,
      totalCount: 6,
      items: [review(2), review(1)],
    }),
  ).toEqual({ items: [review(2), review(1)], next: 0 });
});
