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
  inStock?: boolean;
  sale: ProductSale | null;
};

export type CatalogProductPage = {
  items: CatalogProduct[];
  totalCount: number;
  page: number;
  pageSize: number;
};

export type BrandFacet = {
  id: number;
  name: string;
  count: number;
  /** Served from /api/files; null when the brand has no logo. */
  logoUrl: string | null;
};

export type SpecFacet = {
  value: string;
  count: number;
};

export type CatalogFilterFacets = {
  brands: BrandFacet[];
  connectivity: SpecFacet[];
  paperWidth: SpecFacet[];
  barcodeType: SpecFacet[];
};

export type CategoryMenuEntry = {
  categoryId: number;
  productCount: number;
  filters: CatalogFilterFacets;
  newestProducts: CatalogProduct[];
  cheapestProduct: CatalogProduct | null;
};

export type QuickFilterParam = "connectivity" | "paperWidth" | "barcodeType";

export type QuickFilterChip = {
  param: QuickFilterParam;
  value: string;
  count: number;
  href: string;
};

export type MegaMenuBrandChip = {
  id: number;
  name: string;
  count: number;
  href: string;
};

export type MegaMenuCategory = {
  id: number;
  name: string;
  slug: string;
  viSlug: string;
  enSlug: string;
  totalCount: number;
  quickFilters: QuickFilterChip[];
  brands: MegaMenuBrandChip[];
  featuredProducts: CatalogProduct[];
  cheapestProduct: CatalogProduct | null;
};
