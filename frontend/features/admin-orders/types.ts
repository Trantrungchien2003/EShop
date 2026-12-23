import type { ApiCurrency } from "@/lib/format-price";

export type OrderStatus =
  "new" | "confirmed" | "shipping" | "completed" | "cancelled";

export type PaymentMethod = "cashOnDelivery" | "bankTransfer" | "vnPay";

export type PaymentStatus = "unpaid" | "paid";

export type OrderHistoryKind =
  "status" | "shippingFee" | "payment" | "note" | "serials";

export type OrderListItem = {
  id: number;
  code: string;
  customerName: string;
  phone: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  currency: ApiCurrency;
  total: number;
  amountDue: number;
  itemCount: number;
  createdAt: string;
  leadId: number | null;
};

export type OrderPage = {
  items: OrderListItem[];
  totalCount: number;
  page: number;
  pageSize: number;
};

export type OrderCounts = {
  new: number;
  confirmed: number;
  shipping: number;
  completed: number;
  cancelled: number;
};

export type OrderDetailItem = {
  id: number;
  productId: number;
  sku: string;
  name: string;
  imageUrl: string | null;
  quantity: number;
  tierMinQuantity: number | null;
  resellerLevel: number | null;
  originalUnitPrice: number;
  discountPercent: number;
  unitPrice: number;
  codeDiscount: number;
  lineTotal: number;
  stock: number;
  warrantyMonths: number;
  tracksSerials: boolean;
  serialNumbers: string[];
};

export type OrderHistoryEntry = {
  kind: OrderHistoryKind;
  status: OrderStatus | null;
  note: string | null;
  amount: number | null;
  userEmail: string | null;
  at: string;
};

export type OrderDetail = {
  id: number;
  version: string;
  code: string;
  status: OrderStatus;
  createdAt: string;
  language: string;
  customerName: string;
  phone: string;
  email: string | null;
  countryCode: string;
  province: string | null;
  address: string;
  note: string | null;
  currency: ApiCurrency;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  items: OrderDetailItem[];
  itemsTotal: number;
  discountCode: string | null;
  discountAmount: number;
  shippingFee: number | null;
  total: number;
  paidAmount: number;
  amountDue: number;
  leadId: number | null;
  allowedStatuses: OrderStatus[];
  history: OrderHistoryEntry[];
};

export type InsufficientStockItem = {
  productId: number;
  sku: string;
  name: string;
  quantity: number;
  stock: number;
};

export type MissingSerialsItem = {
  itemId: number;
  sku: string;
  name: string;
  quantity: number;
  assigned: number;
};

export type OrderMutationResult =
  | { status: "saved" }
  | { status: "invalid"; errors: Record<string, string[]> }
  | { status: "notEnoughStock"; items: InsufficientStockItem[] }
  | { status: "missingSerials"; items: MissingSerialsItem[] }
  | { status: "conflict" }
  | {
      status: "signedOut" | "forbidden" | "notFound" | "outdated" | "failed";
    };
