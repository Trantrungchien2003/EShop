import type { CatalogProduct } from "@/lib/catalog/types";

export type CartItemStatus =
  "available" | "notEnoughStock" | "outOfStock" | "quoteOnly" | "unavailable";

export type CartSummaryItem = {
  productId: number;
  product: CatalogProduct | null;
  quantity: number;
  status: CartItemStatus;
  maxQuantity: number | null;
  unitPrice: number | null;
  originalUnitPrice: number | null;
  lineTotal: number | null;
  lineSavings: number | null;
};

export type CartSummary = {
  currency: "vnd" | "usd";
  items: CartSummaryItem[];
  subtotal: number;
  savings: number;
  total: number;
  canCheckOut: boolean;
};

export type CartLabels = {
  home: string;
  breadcrumb: string;
  breadcrumbNav: string;
  title: string;
  itemCountSingular: string;
  itemCountPlural: string;
  emptyHeading: string;
  emptyDescription: string;
  continueShopping: string;
  sku: string;
  originalPrice: string;
  quantityLabel: string;
  decreaseQuantity: string;
  increaseQuantity: string;
  remove: string;
  removeItem: string;
  removeUnavailableItem: string;
  notEnoughStockSingular: string;
  notEnoughStockPlural: string;
  changeQuantityTo: string;
  outOfStock: string;
  quoteOnly: string;
  requestQuote: string;
  unavailable: string;
  blockingNotice: string;
  summaryHeading: string;
  subtotal: string;
  savings: string;
  total: string;
  shippingNote: string;
  checkOut: string;
  loadError: string;
  retry: string;
  storageError: string;
  totalsAnnouncement: string;
  totalsWithSavingsAnnouncement: string;
};
