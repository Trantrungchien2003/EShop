import { API_URL } from "@/lib/api-url";
import type { CatalogCategory } from "@/lib/catalog/types";
import { hasLocale, type Locale } from "@/lib/i18n/locales";

/** A customer page named by a slug that only the API knows. */
export type SlugPage = {
  kind: SlugPageKind;
  locale: Locale;
  slug: string;
};

type SlugPageKind = "products" | "categories" | "articles";

/**
 * No route answers this path, so the [...rest] page renders the translated not-found page, before
 * anything streams and therefore with a real 404.
 */
export const NOT_FOUND_PATH = "/__not-found";

const SLUG_PAGE_PATTERN =
  /^\/([^/]+)\/(products|categories|articles)\/([^/]+)$/;
const CHECK_TIMEOUT_MS = 2000;
const KNOWN_FOR_MS = 5 * 60 * 1000;
const MAX_KNOWN_PAGES = 2000;

/**
 * Pages the API had, until when to trust that. Pages that do not exist are always asked again, so a new
 * product opens at once; prefetched links of existing ones cost the API one call per page in a while.
 */
const knownPages = new Map<string, number>();

export function readSlugPage(pathname: string): SlugPage | null {
  const match = SLUG_PAGE_PATTERN.exec(pathname);
  if (!match || !hasLocale(match[1])) return null;

  try {
    return {
      kind: match[2] as SlugPageKind,
      locale: match[1],
      slug: decodeURIComponent(match[3]),
    };
  } catch {
    // Malformed percent-encoding: the page decides, as for any other address.
    return null;
  }
}

/**
 * False only when the API answered that the page does not exist; null when it gave no clear answer,
 * so that the page decides as before.
 */
export async function slugPageExists(
  page: SlugPage,
  now = Date.now(),
): Promise<boolean | null> {
  const key = page.kind + "/" + page.slug;
  if ((knownPages.get(key) ?? 0) > now) return true;

  const exists =
    page.kind === "categories"
      ? await categoryExists(page.slug, now)
      : await itemExists(page);
  if (exists) remember(key, now);
  return exists;
}

async function itemExists({
  kind,
  locale,
  slug,
}: SlugPage): Promise<boolean | null> {
  // The same request as the page's own, which finds a slug of either language.
  const response = await ask(
    `/api/${kind}/${encodeURIComponent(slug)}?language=${locale}`,
  );
  if (!response) return null;
  await response.body?.cancel();
  if (response.ok) return true;
  return response.status === 404 ? false : null;
}

/** There is no API for one category: the page itself looks for the slug in the visible ones. */
async function categoryExists(
  slug: string,
  now: number,
): Promise<boolean | null> {
  const response = await ask("/api/categories");
  if (!response?.ok) {
    await response?.body?.cancel();
    return null;
  }

  try {
    const categories = (await response.json()) as CatalogCategory[];
    // Either language: the page sends the other language's slug on to its own.
    const slugs = categories.flatMap((category) => [
      category.vi.slug,
      category.en.slug,
    ]);
    for (const known of slugs) remember("categories/" + known, now);
    return slugs.includes(slug);
  } catch {
    return null;
  }
}

async function ask(path: string): Promise<Response | null> {
  try {
    return await fetch(API_URL + path, {
      cache: "no-store",
      signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
    });
  } catch {
    // The API is down or slow: the page shows what it can, as it did before this check.
    return null;
  }
}

function remember(key: string, now: number) {
  if (knownPages.size >= MAX_KNOWN_PAGES) knownPages.clear();
  knownPages.set(key, now + KNOWN_FOR_MS);
}
