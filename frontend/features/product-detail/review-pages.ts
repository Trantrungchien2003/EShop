// New entries may push the last entry from one page onto the next.
export function appendReviewPage<T extends { id: number }>(
  firstIds: number[],
  items: T[],
  page: { items: T[]; page: number; pageSize: number; totalCount: number },
) {
  const seen = new Set([...firstIds, ...items.map((r) => r.id)]);
  return {
    items: [...items, ...page.items.filter((r) => !seen.has(r.id))],
    next: page.page * page.pageSize < page.totalCount ? page.page + 1 : 0,
  };
}
