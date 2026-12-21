import type { ProductCardLabels } from "@/components/product-card";
import { ProductRowGrid, ProductRowSkeleton } from "@/components/product-row";
import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

import { getProductAccessories } from "../get-product";

type ProductAccessoriesProps = {
  productId: number;
  locale: Locale;
  currency: Currency;
  heading: string;
  productLabels: ProductCardLabels;
};

export async function ProductAccessories({
  productId,
  locale,
  currency,
  heading,
  productLabels,
}: ProductAccessoriesProps) {
  const accessories = await getProductAccessories(productId, locale);

  if (accessories.length === 0) return null;

  return (
    <section className="space-y-5 border-t border-border pt-8">
      <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
        {heading}
      </h2>
      <ProductRowGrid
        products={accessories}
        locale={locale}
        currency={currency}
        labels={productLabels}
        headingLevel="h3"
        showAll
      />
    </section>
  );
}

export function ProductAccessoriesSkeleton({ heading }: { heading: string }) {
  return (
    <section className="space-y-5 border-t border-border pt-8" aria-busy="true">
      <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
        {heading}
      </h2>
      <ProductRowSkeleton />
    </section>
  );
}
