import type { CatalogCategory, ProductSale } from "@/lib/catalog/types";

export type ProductText = {
  name: string;
  slug: string;
  description: string;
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
  sale: ProductSale | null;
};
