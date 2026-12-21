import { ProductCard, type ProductCardLabels } from "@/components/product-card";
import type { CatalogProduct } from "@/lib/catalog/types";
import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

export const PRODUCT_ROW_SIZE = 5;

export const PRODUCT_ROW_IMAGE_SIZES =
  "(min-width: 1280px) 270px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw";

/**
 * Hides trailing cards in a 5-card product row so each breakpoint fills complete rows:
 * 4 on phones (2x2), 3 at sm, 4 at lg, and 5 at xl.
 */
export function getCategoryRowItemVisibility(index: number): string {
  if (index === 3) return "grid sm:hidden lg:grid";
  if (index >= 4) return "hidden xl:grid";
  return "grid";
}

type ProductRowGridProps = {
  products: readonly CatalogProduct[];
  locale: Locale;
  currency: Currency;
  labels: ProductCardLabels;
  headingLevel?: "h2" | "h3";
  /** When true, renders every product in a multi-row grid instead of hiding overflow cards in one row. */
  showAll?: boolean;
};

export function ProductRowGrid({
  products,
  locale,
  currency,
  labels,
  headingLevel = "h3",
  showAll = false,
}: ProductRowGridProps) {
  const visibleProducts = showAll
    ? products
    : products.slice(0, PRODUCT_ROW_SIZE);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
      {visibleProducts.map((product, index) => (
        <div
          key={product.id}
          className={showAll ? "grid" : getCategoryRowItemVisibility(index)}
        >
          <ProductCard
            product={product}
            locale={locale}
            currency={currency}
            labels={labels}
            headingLevel={headingLevel}
            imageSizes={PRODUCT_ROW_IMAGE_SIZES}
          />
        </div>
      ))}
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="aspect-square w-full animate-pulse bg-muted motion-reduce:animate-none" />
      <div className="space-y-2 p-3 sm:p-4">
        <div className="h-4 w-4/5 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="h-5 w-1/2 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      </div>
    </div>
  );
}

export function ProductRowSkeleton({
  count = PRODUCT_ROW_SIZE,
}: {
  count?: number;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
      {Array.from({ length: count }, (_, itemIndex) => (
        <div
          key={itemIndex}
          className={getCategoryRowItemVisibility(itemIndex)}
        >
          <ProductCardSkeleton />
        </div>
      ))}
    </div>
  );
}
