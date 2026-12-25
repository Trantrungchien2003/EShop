import type { QuotePdfLabels } from "@/components/quote-pdf-download";

export type {
  CartItemStatus,
  CartSummary,
  CartSummaryItem,
} from "@/lib/cart/cart-summary";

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
  tierNote: string;
  resellerNote: string;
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
  signInToCheckOut: string;
  loadError: string;
  retry: string;
  storageError: string;
  totalsAnnouncement: string;
  totalsWithSavingsAnnouncement: string;
  quotePdf: QuotePdfLabels;
};
