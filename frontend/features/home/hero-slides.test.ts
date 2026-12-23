import { describe, expect, it } from "vitest";

import type { CatalogProduct } from "@/lib/catalog/types";

import {
  buildHeroSlides,
  formatCategoryPriceFrom,
  type HeroSlideLabels,
} from "./hero-slides";

const LABELS: HeroSlideLabels = {
  saleTitle: "On sale",
  saleSubtitle: "Up to -{percent}% off",
  saleHeadline: "Up to {percent}% off",
  saleCta: "See all",
  priceFrom: "From {price}",
  quoteOnly: "Request a quote",
  categoryCta: "Shop category",
  productCountSingular: "{count} product",
  productCountPlural: "{count} products",
  saleCountSingular: "{count} item on sale",
  saleCountPlural: "{count} items on sale",
};

function makeProduct(overrides: Partial<CatalogProduct> = {}): CatalogProduct {
  return {
    id: 1,
    sku: "OCPP-80A",
    name: "OCOM OCPP-80A receipt printer",
    slug: "ocom-ocpp-80a",
    imageUrl: "/images/products/ocpp-80a/1.webp",
    priceVnd: 1_590_000,
    priceUsd: 64,
    isQuoteOnly: false,
    sale: null,
    ...overrides,
  };
}

describe("formatCategoryPriceFrom", () => {
  it("formats regular and sale lowest prices in the active currency", () => {
    expect(
      formatCategoryPriceFrom(
        makeProduct({ priceVnd: 890_000, priceUsd: 36 }),
        "USD",
        "From {price}",
        "Request a quote",
      ),
    ).toBe("From $36.00");

    expect(
      formatCategoryPriceFrom(
        makeProduct({
          priceUsd: 100,
          sale: {
            percent: 20,
            endAt: "2027-03-01T00:00:00Z",
            priceVnd: 2_000_000,
            priceUsd: 80,
          },
        }),
        "USD",
        "From {price}",
        "Request a quote",
      ),
    ).toBe("From $80.00");
  });

  it("falls back to quote-only label when the cheapest item has no price", () => {
    expect(
      formatCategoryPriceFrom(
        makeProduct({ isQuoteOnly: true, priceVnd: null, priceUsd: null }),
        "VND",
        "Giá từ {price}",
        "Liên hệ báo giá",
      ),
    ).toBe("Liên hệ báo giá");

    expect(
      formatCategoryPriceFrom(null, "USD", "From {price}", "Request a quote"),
    ).toBe("Request a quote");
  });
});

describe("buildHeroSlides", () => {
  it("keeps banner order, optional links and phone pictures before a sale", () => {
    const banner = {
      id: 9,
      title: "New",
      subtitle: "Today",
      imageUrl: "/a.jpg",
      mobileImageUrl: "/b.jpg",
      linkPath: "/en/offers",
      endAt: "2027-01-01T00:00:00Z",
    };
    const slides = buildHeroSlides({
      banners: [
        banner,
        {
          ...banner,
          id: 2,
          subtitle: null,
          linkPath: null,
          mobileImageUrl: null,
        },
      ],
      locale: "en",
      currency: "USD",
      onSaleProducts: [
        makeProduct({
          sale: {
            percent: 20,
            endAt: banner.endAt,
            priceVnd: 100,
            priceUsd: 1,
          },
        }),
      ],
      onSaleTotalCount: 1,
      categories: [],
      labels: LABELS,
    });
    expect(slides.map((s) => s.id)).toEqual(["banner-9", "banner-2", "sale"]);
    expect(slides[0]).toMatchObject({
      kind: "banner",
      tabTitle: "New",
      tabSubtitle: "Today",
      imageUrl: "/a.jpg",
      mobileImageUrl: "/b.jpg",
      linkPath: "/en/offers",
    });
    expect(slides[1]).toMatchObject({
      tabSubtitle: "",
      mobileImageUrl: null,
      linkPath: null,
    });
  });
  it("leads with a real sale slide when sales exist and builds category slides with cutouts or product photos", () => {
    const saleA = makeProduct({
      id: 10,
      name: "Sale A",
      imageUrl: "/images/a.webp",
      sale: {
        percent: 10,
        endAt: "2027-05-01T00:00:00Z",
        priceVnd: 1_400_000,
        priceUsd: 57,
      },
    });
    const saleB = makeProduct({
      id: 11,
      name: "Sale B",
      imageUrl: "/images/b.webp",
      sale: {
        percent: 25,
        endAt: "2027-02-01T00:00:00Z",
        priceVnd: 1_190_000,
        priceUsd: 48,
      },
    });

    const slides = buildHeroSlides({
      banners: [],
      locale: "en",
      currency: "USD",
      onSaleProducts: [saleA, saleB],
      onSaleTotalCount: 2,
      categories: [
        {
          category: {
            id: 1,
            name: "Thermal printers",
            slug: "thermal-printers",
            viSlug: "may-in-nhiet",
            enSlug: "thermal-printers",
            totalCount: 7,
          },
          newestProduct: makeProduct({ name: "Printer X" }),
          lowestPriceProduct: makeProduct({ priceUsd: 36 }),
        },
        {
          category: {
            id: 2,
            name: "Handheld POS and PDA",
            slug: "handheld-pos-and-pda",
            viSlug: "may-pos-cam-tay-va-pda",
            enSlug: "handheld-pos-and-pda",
            totalCount: 4,
          },
          newestProduct: makeProduct({
            id: 22,
            name: "PDA M63S",
            imageUrl: "/images/products/ocbs-m63s/1.webp",
          }),
          lowestPriceProduct: makeProduct({
            id: 23,
            priceUsd: 220,
          }),
        },
        {
          category: {
            id: 3,
            name: "Empty category",
            slug: "empty",
            viSlug: "empty",
            enSlug: "empty",
            totalCount: 0,
          },
          newestProduct: null,
          lowestPriceProduct: null,
        },
      ],
      labels: LABELS,
    });

    expect(slides).toHaveLength(3);
    expect(slides[0]).toEqual({
      kind: "sale",
      id: "sale",
      tabTitle: "On sale",
      tabSubtitle: "Up to -25% off",
      headline: "Up to 25% off",
      percent: 25,
      countLabel: "2 items on sale",
      endAt: "2027-02-01T00:00:00Z",
      ctaLabel: "See all",
      ctaHref: "/en/on-sale",
      image: { src: "/images/b.webp", name: "Sale B" },
    });

    expect(slides[1]).toMatchObject({
      kind: "category",
      tabTitle: "Thermal printers",
      tabSubtitle: "From $36.00",
      countLabel: "7 products",
      ctaHref: "/en/categories/thermal-printers",
      image: { kind: "cutout", src: "/images/home/ocpp-80a.webp" },
    });

    expect(slides[2]).toMatchObject({
      kind: "category",
      tabTitle: "Handheld POS and PDA",
      tabSubtitle: "From $220.00",
      countLabel: "4 products",
      ctaHref: "/en/categories/handheld-pos-and-pda",
      image: { kind: "product", src: "/images/products/ocbs-m63s/1.webp" },
    });
  });

  it("omits the sale slide when no sales are running", () => {
    const slides = buildHeroSlides({
      banners: [],
      locale: "vi",
      currency: "VND",
      onSaleProducts: [],
      onSaleTotalCount: 0,
      categories: [
        {
          category: {
            id: 5,
            name: "Ngăn kéo đựng tiền",
            slug: "ngan-keo-dung-tien",
            viSlug: "ngan-keo-dung-tien",
            enSlug: "cash-drawers",
            totalCount: 1,
          },
          newestProduct: makeProduct(),
          lowestPriceProduct: makeProduct({
            isQuoteOnly: true,
            priceVnd: null,
            priceUsd: null,
          }),
        },
      ],
      labels: {
        ...LABELS,
        quoteOnly: "Liên hệ báo giá",
        productCountSingular: "{count} sản phẩm",
      },
    });

    expect(slides).toHaveLength(1);
    expect(slides[0]).toMatchObject({
      kind: "category",
      tabTitle: "Ngăn kéo đựng tiền",
      tabSubtitle: "Liên hệ báo giá",
      countLabel: "1 sản phẩm",
      ctaHref: "/vi/categories/ngan-keo-dung-tien",
    });
  });
});
