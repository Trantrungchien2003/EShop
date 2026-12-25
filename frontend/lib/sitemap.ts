import type { MetadataRoute } from "next";

import { GUIDE_SLUGS } from "@/lib/guides/guide-slugs";
import { normalizeSiteUrl } from "@/lib/site-url";

export type SitemapSlugPair = {
  vi: string;
  en: string;
};

export type SitemapCatalogData = {
  categories: readonly SitemapSlugPair[];
  articles: readonly SitemapSlugPair[];
  products: readonly SitemapSlugPair[];
};

export const STATIC_SITEMAP_PATHS = [
  "",
  "/on-sale",
  "/bundle-builder",
  "/quote-request",
  "/warranty-check",
  "/repair-request",
  "/articles",
  "/about",
  "/contact",
  "/guides",
  ...GUIDE_SLUGS.map((slug) => `/guides/${slug}`),
  "/policies/warranty",
  "/policies/returns",
  "/policies/shipping-payment",
  "/policies/privacy",
] as const;

function buildBilingualEntries(
  baseUrl: string,
  viPath: string,
  enPath: string,
): MetadataRoute.Sitemap {
  const viUrl = `${baseUrl}${viPath}`;
  const enUrl = `${baseUrl}${enPath}`;
  const alternates = {
    languages: {
      vi: viUrl,
      en: enUrl,
      "x-default": viUrl,
    },
  };

  return [
    { url: viUrl, alternates },
    { url: enUrl, alternates },
  ];
}

/** Builds sitemap entries for static pages plus visible categories and products in both languages. */
export function buildSitemapEntries(
  siteUrl: string,
  catalog: SitemapCatalogData | null,
): MetadataRoute.Sitemap {
  const baseUrl = normalizeSiteUrl(siteUrl);
  const entries: MetadataRoute.Sitemap = [];

  for (const path of STATIC_SITEMAP_PATHS) {
    entries.push(...buildBilingualEntries(baseUrl, `/vi${path}`, `/en${path}`));
  }

  if (!catalog) return entries;

  for (const category of catalog.categories) {
    entries.push(
      ...buildBilingualEntries(
        baseUrl,
        `/vi/categories/${encodeURIComponent(category.vi)}`,
        `/en/categories/${encodeURIComponent(category.en)}`,
      ),
    );
  }

  for (const product of catalog.products) {
    entries.push(
      ...buildBilingualEntries(
        baseUrl,
        `/vi/products/${encodeURIComponent(product.vi)}`,
        `/en/products/${encodeURIComponent(product.en)}`,
      ),
    );
  }

  for (const article of catalog.articles) {
    entries.push(
      ...buildBilingualEntries(
        baseUrl,
        `/vi/articles/${encodeURIComponent(article.vi)}`,
        `/en/articles/${encodeURIComponent(article.en)}`,
      ),
    );
  }
  return entries;
}
