import type { ReviewPage, QuestionPage } from "@/features/product-detail/types";
import { getFromPublicApi } from "@/lib/api/public-api";
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { ProductDetailSkeleton } from "@/features/product-detail/components/product-detail-skeleton";
import { ProductDetailView } from "@/features/product-detail/components/product-detail-view";
import { getProductBySlug } from "@/features/product-detail/get-product";
import { truncateMetaDescription } from "@/features/product-detail/product-detail-helpers";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { buildProductJsonLd, serializeJsonLd } from "@/lib/json-ld";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";
import { buildLanguageAlternates, getSiteUrl } from "@/lib/site-url";

type ProductPageProps = PageProps<"/[lang]/products/[slug]">;

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const [locale, { slug }] = await Promise.all([getLocale(), params]);
  const product = await getProductBySlug(slug, locale);
  if (!product) return {};

  const text = product[locale];
  const description = truncateMetaDescription(text.description);

  return {
    title: text.name,
    ...(description ? { description } : {}),
    alternates: buildLanguageAlternates(locale, {
      vi: `/vi/products/${product.vi.slug}`,
      en: `/en/products/${product.en.slug}`,
    }),
  };
}

async function ProductPageContent({ params }: ProductPageProps) {
  const [locale, { slug }] = await Promise.all([getLocale(), params]);
  const [product, dictionary, region] = await Promise.all([
    getProductBySlug(slug, locale),
    getDictionary(),
    getRegion(),
  ]);

  if (!product) notFound();

  const expectedSlug = product[locale].slug;
  if (expectedSlug !== slug) {
    redirect(`/${locale}/products/${expectedSlug}`);
  }

  const currency = getCurrency(region);
  const text = product[locale];
  const price = currency === "VND" ? product.priceVnd : product.priceUsd;
  const salePrice = product.sale
    ? currency === "VND"
      ? product.sale.priceVnd
      : product.sale.priceUsd
    : null;
  const [reviews, questions] = await Promise.all([
    getFromPublicApi<ReviewPage>(
      "/api/products/" + product.id + "/reviews?page=1&pageSize=5",
    ),
    getFromPublicApi<QuestionPage>(
      "/api/products/" + product.id + "/questions?page=1&pageSize=5",
    ),
  ]);
  if (!reviews || !questions) notFound();
  const jsonLd = buildProductJsonLd({
    reviewSummary: product.reviewSummary,
    reviews: reviews.items,
    name: text.name,
    sku: product.sku,
    slug: text.slug,
    locale,
    description: text.description,
    brand: product.brand,
    imageUrls: product.imageUrls,
    inStock: product.inStock,
    isQuoteOnly: product.isQuoteOnly,
    currency,
    price,
    salePrice,
    siteUrl: getSiteUrl(),
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <ProductDetailView
        reviews={reviews}
        questions={questions}
        product={product}
        locale={locale}
        currency={currency}
        dictionary={dictionary}
      />
    </>
  );
}

export default function ProductPage(props: ProductPageProps) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductPageContent {...props} />
    </Suspense>
  );
}
