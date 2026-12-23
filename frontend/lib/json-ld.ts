import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";
import { normalizeSiteUrl, toAbsoluteUrl } from "@/lib/site-url";
import type { PublicStoreInfo } from "@/lib/store/types";

export type ProductJsonLdInput = {
  name: string;
  sku: string;
  slug: string;
  locale: Locale;
  description: string;
  brand: string;
  imageUrls: readonly string[];
  inStock: boolean;
  isQuoteOnly: boolean;
  currency: Currency;
  price: number | null;
  salePrice: number | null;
  reviewSummary: { average: number | null; count: number };
  reviews: readonly {
    displayName: string;
    rating: number;
    comment: string | null;
    createdAt: string;
  }[];
  siteUrl: string;
};

export type StoreJsonLdInput = {
  fallbackName: string;
  locale: Locale;
  siteUrl: string;
  store: PublicStoreInfo | null;
};

function trimToNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** Escapes "<" so JSON-LD can never break out of a <script> tag. */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** Builds Schema.org Product JSON-LD in the page's currency; omits offers for quote-only products. */
export function buildProductJsonLd(
  input: ProductJsonLdInput,
): Record<string, unknown> {
  const baseUrl = normalizeSiteUrl(input.siteUrl);
  const productUrl = `${baseUrl}/${input.locale}/products/${encodeURIComponent(input.slug)}`;
  const images = input.imageUrls
    .map((url) => url.trim())
    .filter((url) => url.length > 0)
    .map((url) => toAbsoluteUrl(url, baseUrl));
  const description = trimToNull(input.description);
  const brand = trimToNull(input.brand);

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.name,
    sku: input.sku,
    url: productUrl,
  };

  if (images.length > 0) {
    data.image = images;
  }

  if (description) {
    data.description = description;
  }

  if (brand) {
    data.brand = {
      "@type": "Brand",
      name: brand,
    };
  }

  if (!input.isQuoteOnly && input.price !== null) {
    const effectivePrice =
      input.salePrice !== null && input.salePrice < input.price
        ? input.salePrice
        : input.price;

    data.offers = {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: input.currency,
      price: effectivePrice,
      availability: input.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    };
  }

  const { average, count } = input.reviewSummary;
  if (count > 0 && average !== null) {
    data.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: average,
      reviewCount: count,
    };
    data.review = input.reviews.slice(0, 5).map((r) => ({
      "@type": "Review",
      author: { "@type": "Person", name: r.displayName },
      reviewRating: { "@type": "Rating", ratingValue: r.rating },
      datePublished: r.createdAt,
      ...(r.comment ? { reviewBody: r.comment } : {}),
    }));
  }
  return data;
}

/** Builds Schema.org Store JSON-LD with name and only the contact details configured in store settings. */
export function buildStoreJsonLd(
  input: StoreJsonLdInput,
): Record<string, unknown> {
  const baseUrl = normalizeSiteUrl(input.siteUrl);
  const otherLocale: Locale = input.locale === "vi" ? "en" : "vi";
  const name = trimToNull(input.store?.storeName) ?? input.fallbackName;
  const address =
    trimToNull(input.store?.address[input.locale]) ??
    trimToNull(input.store?.address[otherLocale]);
  const telephone = trimToNull(input.store?.phone);
  const email = trimToNull(input.store?.email);
  const taxCode = trimToNull(input.store?.taxCode);

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Store",
    name,
    url: `${baseUrl}/${input.locale}`,
  };

  if (telephone) {
    data.telephone = telephone;
  }

  if (email) {
    data.email = email;
  }

  if (taxCode) {
    data.taxID = taxCode;
  }

  if (address) {
    data.address = {
      "@type": "PostalAddress",
      streetAddress: address,
    };
  }

  return data;
}
export function buildArticleJsonLd(input: {
  title: string;
  summary: string;
  slug: string;
  coverImageUrl: string | null;
  publishedAt: string;
  updatedAt: string;
  locale: Locale;
  siteUrl: string;
}) {
  const url = normalizeSiteUrl(input.siteUrl);
  const organization = { "@type": "Organization", name: "ACHOEN", url };
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.title,
    description: input.summary,
    ...(input.coverImageUrl
      ? { image: toAbsoluteUrl(input.coverImageUrl, url) }
      : {}),
    datePublished: input.publishedAt,
    dateModified: input.updatedAt,
    inLanguage: input.locale,
    mainEntityOfPage: `${url}/${input.locale}/articles/${encodeURIComponent(input.slug)}`,
    author: organization,
    publisher: organization,
  };
}
