import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { ProductDetailSkeleton } from "@/features/product-detail/components/product-detail-skeleton";
import { ProductDetailView } from "@/features/product-detail/components/product-detail-view";
import { getProductBySlug } from "@/features/product-detail/get-product";
import { truncateMetaDescription } from "@/features/product-detail/product-detail-helpers";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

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
    alternates: {
      canonical: `/${locale}/products/${text.slug}`,
      languages: {
        vi: `/vi/products/${product.vi.slug}`,
        en: `/en/products/${product.en.slug}`,
      },
    },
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

  return (
    <ProductDetailView
      product={product}
      locale={locale}
      currency={currency}
      dictionary={dictionary}
    />
  );
}

export default function ProductPage(props: ProductPageProps) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductPageContent {...props} />
    </Suspense>
  );
}
