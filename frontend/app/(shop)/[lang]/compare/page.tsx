import { Suspense } from "react";
import type { Metadata } from "next";

import { CatalogCategoryLinks } from "@/components/catalog-category-links";
import { ComparePageSkeleton } from "@/features/compare/components/compare-skeleton";
import { CompareView } from "@/features/compare/components/compare-view";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

export async function generateMetadata(): Promise<Metadata> {
  const { compare } = await getDictionary();

  return {
    title: compare.title,
    robots: {
      index: false,
      follow: true,
    },
  };
}

async function ComparePageContent() {
  const [locale, dictionary, region] = await Promise.all([
    getLocale(),
    getDictionary(),
    getRegion(),
  ]);
  const currency = getCurrency(region);
  const { catalog, compare, product, productDetail, specs, specValues } =
    dictionary;

  return (
    <Suspense fallback={<ComparePageSkeleton />}>
      <CompareView
        locale={locale}
        currency={currency}
        labels={{
          title: compare.title,
          breadcrumb: compare.breadcrumb,
          count: compare.count,
          addOneMore: compare.addOneMore,
          differencesOnly: compare.differencesOnly,
          allSpecsSame: compare.allSpecsSame,
          clearAll: compare.clearAll,
          productColumn: compare.productColumn,
          removeProduct: compare.removeProduct,
          addToCart: compare.addToCart,
          addedToCart: compare.addedToCart,
          viewCart: compare.viewCart,
          requestQuote: compare.requestQuote,
          inStock: compare.inStock,
          outOfStock: compare.outOfStock,
          availability: compare.availability,
          brand: compare.brand,
          category: compare.category,
          warranty: compare.warranty,
          warrantyMonths: compare.warrantyMonths,
          notSpecified: compare.notSpecified,
          emptyHeading: compare.emptyHeading,
          emptyDescription: compare.emptyDescription,
          browseCategories: compare.browseCategories,
          loadError: compare.loadError,
          retry: compare.retry,
          home: catalog.home,
          breadcrumbNav: catalog.breadcrumb,
          quoteOnly: product.quoteOnly,
          originalPrice: product.originalPrice,
          cartFullError: productDetail.cartFullError,
          cartStorageError: productDetail.cartStorageError,
        }}
        specLabels={specs}
        specValues={specValues}
        emptyCategories={
          <CatalogCategoryLinks
            locale={locale}
            label={compare.browseCategories}
            centered
          />
        }
      />
    </Suspense>
  );
}

export default function ComparePage() {
  return (
    <Suspense fallback={<ComparePageSkeleton />}>
      <ComparePageContent />
    </Suspense>
  );
}
