import type { Review, ReviewPage } from "./types";

// New reviews may push the last entry from one page onto the next.
export function appendReviewPage(
  firstIds: number[],
  items: Review[],
  page: ReviewPage,
) {
  const seen = new Set([...firstIds, ...items.map((r) => r.id)]);
  return {
    items: [...items, ...page.items.filter((r) => !seen.has(r.id))],
    next: page.page * page.pageSize < page.totalCount ? page.page + 1 : 0,
  };
}
