import type { Locale } from "@/lib/i18n/locales";

export type OrderStatus =
  "new" | "confirmed" | "shipping" | "completed" | "cancelled";

export type PaymentMethod = "cashOnDelivery" | "bankTransfer" | "vnPay";

export type PaymentStatus = "unpaid" | "paid";

export type OrderTrackingItem = {
  productId: number;
  sku: string;
  name: string;
  quantity: number;
  tierMinQuantity: number | null;
  resellerLevel: number | null;
  originalUnitPrice: number;
  discountPercent: number | null;
  unitPrice: number;
  codeDiscount: number;
  lineTotal: number;
};

export type OrderHistoryEntry = {
  status: OrderStatus;
  at: string;
};

export type BankTransferInfo = {
  bankName: string;
  accountNumber: string;
  accountName: string;
  amount: number;
  content: string;
  qrPayload: string;
};

export type OrderTracking = {
  code: string;
  status: OrderStatus;
  createdAt: string;
  language: Locale;
  currency: "vnd" | "usd";
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  items: OrderTrackingItem[];
  itemsTotal: number;
  discountCode: string | null;
  discountAmount: number;
  shippingFee: number | null;
  total: number;
  amountDue: number;
  history: OrderHistoryEntry[];
  bankTransfer: BankTransferInfo | null;
  canPayOnline: boolean;
};
