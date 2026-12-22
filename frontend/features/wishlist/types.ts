import type { ProductCardLabels } from "@/components/product-card";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

export type WishlistLabels = Dictionary["wishlist"] & {
  home: string;
  breadcrumbNav: string;
  accountTitle: string;
  backToAccount: string;
  product: ProductCardLabels;
};
