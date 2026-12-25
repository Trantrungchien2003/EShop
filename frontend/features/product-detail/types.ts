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

export type Review = {
  id: number;
  displayName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
};
export type ReviewPage = {
  items: Review[];
  page: number;
  pageSize: number;
  totalCount: number;
};

export type ProductDetail = {
  reviewSummary: { average: number | null; count: number };
  id: number;
  sku: string;
  vi: ProductText;
  en: ProductText;
  brand: string;
  brandLogoUrl: string | null;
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

export type Question = {
  id: number;
  displayName: string;
  question: string;
  answer: string;
  answeredAt: string;
};
export type QuestionPage = Omit<ReviewPage, "items"> & { items: Question[] };
