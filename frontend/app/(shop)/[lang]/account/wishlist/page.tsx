import { Suspense } from "react";
import type { Metadata } from "next";

import { CatalogCategoryLinks } from "@/components/catalog-category-links";
import { FreshContent } from "@/components/fresh-content";
import { WishlistSkeleton } from "@/features/wishlist/components/wishlist-skeleton";
import { WishlistView } from "@/features/wishlist/components/wishlist-view";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

export async function generateMetadata(): Promise<Metadata> {
  const { wishlist } = await getDictionary();

  return {
    title: wishlist.title,
    robots: {
      index: false,
      follow: true,
    },
  };
}

async function WishlistPageContent() {
  const [locale, dictionary, region] = await Promise.all([
    getLocale(),
    getDictionary(),
    getRegion(),
  ]);
  const currency = getCurrency(region);
  const { account, catalog, product, wishlist } = dictionary;

  return (
    <FreshContent>
      <WishlistView
        locale={locale}
        currency={currency}
        labels={{
          ...wishlist,
          home: catalog.home,
          breadcrumbNav: catalog.breadcrumb,
          accountTitle: account.accountTitle,
          backToAccount: account.backToAccount,
          product,
        }}
        emptyCategories={
          <CatalogCategoryLinks
            locale={locale}
            label={wishlist.browseCategories}
            centered
          />
        }
      />
    </FreshContent>
  );
}

export default function WishlistPage() {
  return (
    <Suspense fallback={<WishlistSkeleton />}>
      <WishlistPageContent />
    </Suspense>
  );
}
