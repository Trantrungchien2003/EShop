import type { MetadataRoute } from "next";
import { unstable_rethrow } from "next/navigation";

import { getFromPublicApi } from "@/lib/api/public-api";
import { getSiteUrl } from "@/lib/site-url";
import { buildSitemapEntries, type SitemapCatalogData } from "@/lib/sitemap";

async function getSitemapCatalog(): Promise<SitemapCatalogData | null> {
  try {
    return await getFromPublicApi<SitemapCatalogData>("/api/sitemap");
  } catch (error) {
    // Next.js uses errors for its own signals, such as deferring dynamic routes during build.
    unstable_rethrow(error);
    console.error("The sitemap catalog could not be loaded.", error);
    return null;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = await getSitemapCatalog();
  return buildSitemapEntries(getSiteUrl(), catalog);
}
