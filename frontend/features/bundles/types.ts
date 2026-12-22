import type { CatalogProduct } from "@/lib/catalog/types";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

export type { QuotePdfLabels } from "@/components/quote-pdf-download";

export type BundleCategory = {
  id: number;
  name: string;
  slug: string;
  products: CatalogProduct[];
  totalCount: number;
};

export type BundleLabels = Dictionary["bundles"] & {
  productQuoteOnly: string;
  originalPrice: string;
};
