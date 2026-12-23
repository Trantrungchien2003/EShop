import type { PriceTier } from "@/lib/catalog/price-tiers";

import type { CatalogCategory, ProductSale } from "@/lib/catalog/types";

export type ProductText = {
  name: string;
  slug: string;
  description: string;
  compatibility: string;
};

export type ProductDownload = {
  id: number;
  title: string;
  fileName: string;
  sizeBytes: number;
  url: string;
};

export type ProductDetail = {
  id: number;
  sku: string;
  vi: ProductText;
  en: ProductText;
  brand: string;
  category: CatalogCategory | null;
  imageUrls: string[];
  specs: Record<string, string[]>;
  warrantyMonths: number;
  inStock: boolean;
  isQuoteOnly: boolean;
  priceVnd: number | null;
  priceUsd: number | null;
  priceTiers: PriceTier[];
  sale: ProductSale | null;
  youTubeVideoId: string | null;
  downloads: ProductDownload[];
};
