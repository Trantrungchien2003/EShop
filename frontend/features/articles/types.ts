import type { Article, ArticlePage as Page } from "@/lib/articles/types";
export type ArticlePicture = { id: number; url: string };
export type ArticleDetail = Omit<Article, "products"> & {
  isPublished: boolean;
  createdAt: string;
  images: ArticlePicture[];
  version: string;
};
export type ArticlePage = Page<
  Pick<
    ArticleDetail,
    | "id"
    | "kind"
    | "coverImageUrl"
    | "isPublished"
    | "publishedAt"
    | "updatedAt"
  > & { viTitle: string }
>;
