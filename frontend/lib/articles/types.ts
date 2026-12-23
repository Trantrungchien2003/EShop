import type { CatalogProduct } from "@/lib/catalog/types";
export type ArticleKind = "news" | "guide";
export type ArticleText = {
  title: string;
  slug: string;
  summary: string;
  body: string;
};
export type ArticleSummary = Omit<ArticleText, "body"> & {
  id: number;
  kind: ArticleKind;
  coverImageUrl: string | null;
  publishedAt: string;
};
export type Article = {
  id: number;
  kind: ArticleKind;
  coverImageUrl: string | null;
  publishedAt: string | null;
  updatedAt: string;
  vi: ArticleText;
  en: ArticleText;
  products: CatalogProduct[];
};
export type ArticlePage<T> = {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
};
