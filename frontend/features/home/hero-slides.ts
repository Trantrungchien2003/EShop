import { getCategoryCutout } from "@/lib/catalog/category-visuals";
import { getDisplayPrice } from "@/lib/catalog/display-price";
import type { CatalogProduct, MegaMenuCategory } from "@/lib/catalog/types";
import { formatPrice, type Currency } from "@/lib/format-price";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";

import {
  formatProductCount,
  getEarliestSaleEnd,
  getHighestSalePercent,
} from "./home-helpers";

export type HeroSlideImage =
  | { kind: "cutout"; src: string; width: number; height: number }
  | { kind: "product"; src: string };

export type HeroSaleSlide = {
  kind: "sale";
  id: "sale";
  tabTitle: string;
  tabSubtitle: string;
  headline: string;
  percent: number;
  countLabel: string;
  endAt: string | null;
  ctaLabel: string;
  ctaHref: string;
  image: { src: string; name: string } | null;
};

export type HeroCategorySlide = {
  kind: "category";
  id: string;
  categoryId: number;
  tabTitle: string;
  tabSubtitle: string;
  headline: string;
  priceLabel: string;
  countLabel: string;
  ctaLabel: string;
  ctaHref: string;
  image: HeroSlideImage | null;
  featuredProductName: string | null;
};

export type PublicBanner = {
  id: number;
  title: string;
  subtitle: string | null;
  linkPath: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  endAt: string;
};

export type HeroBannerSlide = {
  kind: "banner";
  id: string;
  tabTitle: string;
  tabSubtitle: string;
  imageUrl: string;
  mobileImageUrl: string | null;
  linkPath: string | null;
};

export type HeroSlide = HeroBannerSlide | HeroSaleSlide | HeroCategorySlide;

export type HeroSlideCategoryInput = {
  category: Pick<
    MegaMenuCategory,
    "id" | "name" | "slug" | "viSlug" | "enSlug" | "totalCount"
  >;
  newestProduct: CatalogProduct | null;
  lowestPriceProduct: CatalogProduct | null;
};

export type HeroSlideLabels = {
  saleTitle: string;
  saleSubtitle: string;
  saleHeadline: string;
  saleCta: string;
  priceFrom: string;
  quoteOnly: string;
  categoryCta: string;
  productCountSingular: string;
  productCountPlural: string;
  saleCountSingular: string;
  saleCountPlural: string;
};

/** Formats the "Giá từ <price>" / "From <price>" label for a category's lowest-priced item. */
export function formatCategoryPriceFrom(
  product: Pick<
    CatalogProduct,
    "isQuoteOnly" | "priceVnd" | "priceUsd" | "sale"
  > | null,
  currency: Currency,
  priceFromTemplate: string,
  quoteOnlyLabel: string,
): string {
  if (!product) return quoteOnlyLabel;
  const price = getDisplayPrice(product, currency);
  if (price.kind === "quote") return quoteOnlyLabel;
  return formatTemplate(priceFromTemplate, {
    price: formatPrice(price.price, currency),
  });
}

function pickSaleHighlightImage(
  products: readonly CatalogProduct[],
): { src: string; name: string } | null {
  let best: CatalogProduct | null = null;
  for (const product of products) {
    if (!product.imageUrl) continue;
    if (!best || (product.sale?.percent ?? 0) > (best.sale?.percent ?? 0)) {
      best = product;
    }
  }
  return best?.imageUrl ? { src: best.imageUrl, name: best.name } : null;
}

/** Scheduled banners precede the sale and populated categories. */
export function buildHeroSlides(options: {
  banners: readonly PublicBanner[];
  locale: Locale;
  currency: Currency;
  onSaleProducts: readonly CatalogProduct[];
  onSaleTotalCount: number;
  categories: readonly HeroSlideCategoryInput[];
  labels: HeroSlideLabels;
}): HeroSlide[] {
  const {
    locale,
    currency,
    onSaleProducts,
    onSaleTotalCount,
    categories,
    labels,
  } = options;
  const slides: HeroSlide[] = options.banners.map((banner) => ({
    kind: "banner",
    id: `banner-${banner.id}`,
    tabTitle: banner.title,
    tabSubtitle: banner.subtitle ?? "",
    imageUrl: banner.imageUrl,
    mobileImageUrl: banner.mobileImageUrl,
    linkPath: banner.linkPath,
  }));

  const highestPercent = getHighestSalePercent(onSaleProducts);
  if (onSaleTotalCount > 0 && highestPercent > 0) {
    slides.push({
      kind: "sale",
      id: "sale",
      tabTitle: labels.saleTitle,
      tabSubtitle: formatTemplate(labels.saleSubtitle, {
        percent: highestPercent,
      }),
      headline: formatTemplate(labels.saleHeadline, {
        percent: highestPercent,
      }),
      percent: highestPercent,
      countLabel: formatProductCount(
        onSaleTotalCount,
        labels.saleCountSingular,
        labels.saleCountPlural,
      ),
      endAt: getEarliestSaleEnd(onSaleProducts),
      ctaLabel: labels.saleCta,
      ctaHref: `/${locale}/on-sale`,
      image: pickSaleHighlightImage(onSaleProducts),
    });
  }

  for (const entry of categories) {
    if (entry.category.totalCount <= 0) continue;

    const cutout = getCategoryCutout([
      entry.category.enSlug,
      entry.category.viSlug,
      entry.category.slug,
    ]);
    const image: HeroSlideImage | null = cutout
      ? { kind: "cutout", ...cutout }
      : entry.newestProduct?.imageUrl
        ? { kind: "product", src: entry.newestProduct.imageUrl }
        : null;

    const priceLabel = formatCategoryPriceFrom(
      entry.lowestPriceProduct,
      currency,
      labels.priceFrom,
      labels.quoteOnly,
    );

    slides.push({
      kind: "category",
      id: `category-${entry.category.id}`,
      categoryId: entry.category.id,
      tabTitle: entry.category.name,
      tabSubtitle: priceLabel,
      headline: entry.category.name,
      priceLabel,
      countLabel: formatProductCount(
        entry.category.totalCount,
        labels.productCountSingular,
        labels.productCountPlural,
      ),
      ctaLabel: labels.categoryCta,
      ctaHref: `/${locale}/categories/${entry.category.slug}`,
      image,
      featuredProductName: entry.newestProduct?.name ?? null,
    });
  }

  return slides;
}
