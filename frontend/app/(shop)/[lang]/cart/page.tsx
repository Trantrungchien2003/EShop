import { Suspense } from "react";
import type { Metadata } from "next";

import { CatalogCategoryLinks } from "@/components/catalog-category-links";
import { CartPageSkeleton } from "@/features/cart/components/cart-skeleton";
import { CartView } from "@/features/cart/components/cart-view";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

export async function generateMetadata(): Promise<Metadata> {
  const { cart } = await getDictionary();

  return {
    title: cart.title,
    robots: {
      index: false,
      follow: true,
    },
  };
}

async function CartPageContent() {
  const [locale, dictionary, region] = await Promise.all([
    getLocale(),
    getDictionary(),
    getRegion(),
  ]);
  const currency = getCurrency(region);
  const { cart, catalog, product, quotePdf } = dictionary;

  return (
    <CartView
      locale={locale}
      currency={currency}
      labels={{
        home: catalog.home,
        breadcrumb: cart.breadcrumb,
        breadcrumbNav: catalog.breadcrumb,
        title: cart.title,
        itemCountSingular: cart.itemCountSingular,
        itemCountPlural: cart.itemCountPlural,
        emptyHeading: cart.emptyHeading,
        emptyDescription: cart.emptyDescription,
        continueShopping: cart.continueShopping,
        sku: cart.sku,
        originalPrice: product.originalPrice,
        tierNote: product.tierNote,
        resellerNote: product.resellerNote,
        quantityLabel: cart.quantityLabel,
        decreaseQuantity: cart.decreaseQuantity,
        increaseQuantity: cart.increaseQuantity,
        remove: cart.remove,
        removeItem: cart.removeItem,
        removeUnavailableItem: cart.removeUnavailableItem,
        notEnoughStockSingular: cart.notEnoughStockSingular,
        notEnoughStockPlural: cart.notEnoughStockPlural,
        changeQuantityTo: cart.changeQuantityTo,
        outOfStock: cart.outOfStock,
        quoteOnly: cart.quoteOnly,
        requestQuote: cart.requestQuote,
        unavailable: cart.unavailable,
        blockingNotice: cart.blockingNotice,
        summaryHeading: cart.summaryHeading,
        subtotal: cart.subtotal,
        savings: cart.savings,
        total: cart.total,
        shippingNote: cart.shippingNote,
        checkOut: cart.checkOut,
        signInToCheckOut: cart.signInToCheckOut,
        loadError: cart.loadError,
        retry: cart.retry,
        storageError: cart.storageError,
        totalsAnnouncement: cart.totalsAnnouncement,
        totalsWithSavingsAnnouncement: cart.totalsWithSavingsAnnouncement,
        quotePdf,
      }}
      emptyCategories={
        <CatalogCategoryLinks
          locale={locale}
          label={cart.browseCategories}
          centered
        />
      }
    />
  );
}

export default function CartPage() {
  return (
    <Suspense fallback={<CartPageSkeleton />}>
      <CartPageContent />
    </Suspense>
  );
}
