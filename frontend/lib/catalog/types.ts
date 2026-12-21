export type CategoryTranslation = {
  name: string;
  slug: string;
};

export type CatalogCategory = {
  id: number;
  vi: CategoryTranslation;
  en: CategoryTranslation;
};

export type ProductSale = {
  percent: number;
  endAt: string;
  priceVnd: number | null;
  priceUsd: number | null;
};

export type CatalogProduct = {
  id: number;
  sku: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  priceVnd: number | null;
  priceUsd: number | null;
  isQuoteOnly: boolean;
  sale: ProductSale | null;
};

export type CatalogProductPage = {
  items: CatalogProduct[];
  totalCount: number;
  page: number;
  pageSize: number;
};
