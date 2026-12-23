import type { PriceTier } from "@/lib/catalog/price-tiers";

export type ProductText = {
  name: string;
  slug: string;
  description: string;
  compatibility: string;
};

export type Product = {
  id: number;
  /** Send it back when saving, so that newer changes are not overwritten. */
  version: string;
  sku: string;
  categoryId: number;
  brandId: number;
  stock: number;
  tracksSerials: boolean;
  warrantyMonths: number;
  isQuoteOnly: boolean;
  isActive: boolean;
  /** Both prices are null when quote-only. */
  priceVnd: number | null;
  priceUsd: number | null;
  priceTiers: PriceTier[];
  resellerPrices: {
    level: 1 | 2 | 3;
    currencyCode: "vnd" | "usd";
    price: number;
  }[];
  videoUrl: string | null;
  specs: Record<string, string[]>;
  vi: ProductText;
  en: ProductText;
  /** In the order customers see them. The first one is the main picture. */
  images: ProductImage[];
  downloads: ProductDownload[];
  accessories: ProductAccessory[];
};

export type ProductAccessory = {
  id: number;
  sku: string;
  name: string;
  imageUrl: string | null;
  isActive: boolean;
};

export type ProductImage = {
  id: number;
  url: string;
};

/** A driver or document that customers can download. */
export type ProductDownload = {
  id: number;
  title: string;
  /** The name the file gets on the customer's computer. */
  fileName: string;
  sizeBytes: number;
  url: string;
};

export type ProductSummary = {
  id: number;
  sku: string;
  name: string;
  categoryName: string;
  brandName: string;
  imageUrl: string | null;
  stock: number;
  priceVnd: number | null;
  priceUsd: number | null;
  isQuoteOnly: boolean;
  isActive: boolean;
};

export type ProductPage = {
  items: ProductSummary[];
  totalCount: number;
  page: number;
  pageSize: number;
};

/** A category or brand to choose from. */
export type Option = {
  id: number;
  label: string;
};
