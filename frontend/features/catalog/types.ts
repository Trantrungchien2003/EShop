import type { CatalogProduct } from "@/lib/catalog/types";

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
