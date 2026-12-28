import { readFromApi, saveFlag } from "@/lib/api/save-flag";
import type { SaveResult } from "@/lib/api/save-to-api";

import type { ArticlePage } from "./types";

const ARTICLES_API = "/api/admin/articles";
const PAGE_SIZE = 100;

/** Publishes or hides a saved article as it is now. */
export function setArticlePublished(
  id: number,
  isPublished: boolean,
): Promise<SaveResult> {
  return saveFlag(`${ARTICLES_API}/${id}`, "isPublished", isPublished);
}

export type PublishAllResult = {
  publishedCount: number;
  failedTitles: string[];
  /** The hidden articles could not be listed, so nothing was tried. */
  error?: SaveResult;
};

/** Publishes every hidden article, oldest first. One that fails does not stop the others. */
export async function publishAllArticles(): Promise<PublishAllResult> {
  const hidden: ArticlePage["items"] = [];
  let totalCount = 0;
  let page = 1;
  do {
    const result = await readFromApi<ArticlePage>(
      `${ARTICLES_API}?status=hidden&page=${page}&pageSize=${PAGE_SIZE}`,
    );
    if (result.status !== "saved" || !result.data)
      return { publishedCount: 0, failedTitles: [], error: result };
    hidden.push(...result.data.items);
    totalCount = result.data.totalCount;
    page++;
  } while ((page - 1) * PAGE_SIZE < totalCount);

  const failedTitles: string[] = [];
  for (const { id, viTitle } of hidden.sort((a, b) => a.id - b.id)) {
    const result = await setArticlePublished(id, true);
    if (result.status !== "saved") failedTitles.push(viTitle);
  }
  return { publishedCount: hidden.length - failedTitles.length, failedTitles };
}
