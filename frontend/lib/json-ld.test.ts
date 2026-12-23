import { describe, expect, it } from "vitest";

import type { PublicStoreInfo } from "@/lib/store/types";

import {
  buildArticleJsonLd,
  buildProductJsonLd,
  buildStoreJsonLd,
  serializeJsonLd,
} from "./json-ld";

describe("serializeJsonLd", () => {
  it("escapes < characters to prevent breaking out of script tags", () => {
    const serialized = serializeJsonLd({
      name: "Printer </script><script>alert(1)</script>",
    });

    expect(serialized).not.toContain("<");
    expect(serialized).toContain("\\u003c/script>");
    expect(JSON.parse(serialized)).toEqual({
      name: "Printer </script><script>alert(1)</script>",
    });
  });
});

describe("buildProductJsonLd", () => {
  it("builds a complete Product object with sale price and absolute image URLs", () => {
    const jsonLd = buildProductJsonLd({
      reviewSummary: { average: null, count: 0 },
      reviews: [],
      ...{ resellerPrices: [{ level: 1, currencyCode: "vnd", price: 678921 }] },
      name: "Máy in hóa đơn OCPP-80A",
      sku: "OCPP-80A",
      slug: "may-in-hoa-don-ocpp-80a",
      locale: "vi",
      description: "Máy in nhiệt khổ 80mm.",
      brand: "OCOM",
      imageUrls: [
        "/images/products/ocpp-80a/1.webp",
        "https://cdn.example/2.webp",
      ],
      inStock: true,
      isQuoteOnly: false,
      currency: "VND",
      price: 1_500_000,
      salePrice: 1_200_000,
      siteUrl: "https://shop.example/",
    });

    expect(jsonLd).toEqual({
      "@context": "https://schema.org",
      "@type": "Product",
      name: "Máy in hóa đơn OCPP-80A",
      sku: "OCPP-80A",
      url: "https://shop.example/vi/products/may-in-hoa-don-ocpp-80a",
      image: [
        "https://shop.example/images/products/ocpp-80a/1.webp",
        "https://cdn.example/2.webp",
      ],
      description: "Máy in nhiệt khổ 80mm.",
      brand: {
        "@type": "Brand",
        name: "OCOM",
      },
      offers: {
        "@type": "Offer",
        url: "https://shop.example/vi/products/may-in-hoa-don-ocpp-80a",
        priceCurrency: "VND",
        price: 1_200_000,
        availability: "https://schema.org/InStock",
      },
    });
  });

  it("uses regular price and OutOfStock when out of stock and not on sale", () => {
    const jsonLd = buildProductJsonLd({
      reviewSummary: { average: null, count: 0 },
      reviews: [],
      name: "Cash Drawer ECD-410G",
      sku: "ECD-410G",
      slug: "cash-drawer-ecd-410g",
      locale: "en",
      description: "   ",
      brand: "ACHOEN",
      imageUrls: [],
      inStock: false,
      isQuoteOnly: false,
      currency: "USD",
      price: 45,
      salePrice: null,
      siteUrl: "https://shop.example",
    });

    expect(jsonLd).not.toHaveProperty("image");
    expect(jsonLd).not.toHaveProperty("description");
    expect(jsonLd.offers).toEqual({
      "@type": "Offer",
      url: "https://shop.example/en/products/cash-drawer-ecd-410g",
      priceCurrency: "USD",
      price: 45,
      availability: "https://schema.org/OutOfStock",
    });
  });

  it("omits offers for quote-only products", () => {
    const jsonLd = buildProductJsonLd({
      reviewSummary: { average: null, count: 0 },
      reviews: [],
      name: "Touch POS 1802",
      sku: "POS-1802",
      slug: "touch-pos-1802",
      locale: "en",
      description: "Dual-screen POS terminal.",
      brand: "OCOM",
      imageUrls: ["/images/products/pos-1802/1.webp"],
      inStock: true,
      isQuoteOnly: true,
      currency: "USD",
      price: null,
      salePrice: null,
      siteUrl: "https://shop.example",
    });

    expect(jsonLd).not.toHaveProperty("offers");
    expect(jsonLd["@type"]).toBe("Product");
  });
});

describe("buildStoreJsonLd", () => {
  const fullStore: PublicStoreInfo = {
    storeName: "Công ty TNHH Thiết Bị POS ACHOEN",
    address: {
      vi: "123 Lê Lợi, Quận 1, TP. Hồ Chí Minh",
      en: "123 Le Loi, District 1, Ho Chi Minh City",
    },
    phone: "0912345678",
    zaloPhone: "0912345678",
    whatsAppPhone: "0912345678",
    email: "sales@achoen.example",
    taxCode: "0312345678",
    acceptsBankTransfer: true,
  };

  it("includes configured contact fields in the active language", () => {
    expect(
      buildStoreJsonLd({
        fallbackName: "ACHOEN",
        locale: "en",
        siteUrl: "https://shop.example/",
        store: fullStore,
      }),
    ).toEqual({
      "@context": "https://schema.org",
      "@type": "Store",
      name: "Công ty TNHH Thiết Bị POS ACHOEN",
      url: "https://shop.example/en",
      telephone: "0912345678",
      email: "sales@achoen.example",
      taxID: "0312345678",
      address: {
        "@type": "PostalAddress",
        streetAddress: "123 Le Loi, District 1, Ho Chi Minh City",
      },
    });
  });

  it("omits unset fields and falls back to the site name when store info is unavailable", () => {
    expect(
      buildStoreJsonLd({
        fallbackName: "ACHOEN",
        locale: "vi",
        siteUrl: "https://shop.example",
        store: null,
      }),
    ).toEqual({
      "@context": "https://schema.org",
      "@type": "Store",
      name: "ACHOEN",
      url: "https://shop.example/vi",
    });
  });
});

it("limits structured reviews to five and omits empty ratings", () => {
  const review = {
    displayName: "N. An",
    rating: 5,
    createdAt: "2026-12-22",
    comment: "Tốt",
    email: "private",
  };
  const input = {
    name: "POS",
    sku: "P",
    slug: "pos",
    locale: "vi" as const,
    description: "",
    brand: "",
    imageUrls: [],
    inStock: true,
    isQuoteOnly: true,
    currency: "VND" as const,
    price: null,
    salePrice: null,
    siteUrl: "https://example.com",
    reviews: Array(6).fill(review),
    reviewSummary: { count: 6, average: 4.8 },
  };
  const data = buildProductJsonLd(input);
  expect(data.aggregateRating).toMatchObject({
    ratingValue: 4.8,
    reviewCount: 6,
  });
  expect(data.review).toHaveLength(5);
  expect(data.review).toContainEqual({
    "@type": "Review",
    author: { "@type": "Person", name: "N. An" },
    reviewRating: { "@type": "Rating", ratingValue: 5 },
    datePublished: review.createdAt,
    reviewBody: "Tốt",
  });
  const empty = buildProductJsonLd({
    ...input,
    reviewSummary: { count: 0, average: null },
  });
  expect(empty).not.toHaveProperty("review");
  expect(empty).not.toHaveProperty("aggregateRating");
});
it("identifies a translated article and its publisher", () => {
  const org = {
    "@type": "Organization",
    name: "ACHOEN",
    url: "https://shop.example",
  };
  expect(
    buildArticleJsonLd({
      siteUrl: org.url + "/",
      locale: "vi",
      slug: "chon-may",
      title: "Chọn máy",
      summary: "Mẹo",
      coverImageUrl: "/cover.jpg",
      publishedAt: "2026-01-01",
      updatedAt: "2026-02-01",
    }),
  ).toMatchObject({
    "@type": "Article",
    headline: "Chọn máy",
    description: "Mẹo",
    image: org.url + "/cover.jpg",
    inLanguage: "vi",
    mainEntityOfPage: org.url + "/vi/articles/chon-may",
    author: org,
    publisher: org,
    datePublished: "2026-01-01",
    dateModified: "2026-02-01",
  });
});
