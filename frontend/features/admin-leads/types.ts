export type LeadStatus = "new" | "contacted" | "converted" | "closed";

export type LeadOrderStatus =
  "new" | "confirmed" | "shipping" | "completed" | "cancelled";

export type LeadPaymentMethod = "cashOnDelivery" | "bankTransfer" | "vnPay";

export type LeadAssignee = {
  id: number;
  email: string;
};

export type LeadListItem = {
  id: number;
  createdAt: string;
  source: string;
  status: LeadStatus;
  name: string;
  phone: string;
  email: string | null;
  countryCode: string;
  product: { id: number; name: string } | null;
  quantity: number | null;
  assignedTo: LeadAssignee | null;
  orderId: number | null;
};

export type LeadPage = {
  items: LeadListItem[];
  totalCount: number;
  page: number;
  pageSize: number;
};

export type LeadCounts = {
  new: number;
  contacted: number;
  converted: number;
  closed: number;
};

export type LeadDetailProduct = {
  id: number;
  sku: string;
  name: string;
  isQuoteOnly: boolean;
};

export type LeadDetailOrder = {
  id: number;
  code: string;
  status: LeadOrderStatus;
};

export type LeadDetail = {
  id: number;
  version: string;
  createdAt: string;
  consentAt: string | null;
  chatNumber: number | null;
  source: string;
  status: LeadStatus;
  language: string;
  name: string;
  phone: string | null;
  email: string | null;
  countryCode: string;
  product: LeadDetailProduct | null;
  quantity: number | null;
  message: string;
  staffNote: string | null;
  assignedTo: LeadAssignee | null;
  order: LeadDetailOrder | null;
};

export type OrderProduct = {
  id: number;
  sku: string;
  name: string;
  isQuoteOnly: boolean;
  priceVnd: number | null;
  priceUsd: number | null;
  salePriceVnd: number | null;
  salePriceUsd: number | null;
  stock: number;
};

export type CreateLeadOrderItem = {
  productId: number;
  quantity: number;
  unitPrice: number | null;
};

export type CreateLeadOrderBody = {
  version: string;
  customerName: string;
  phone: string;
  email: string | null;
  countryCode: string;
  province: string;
  address: string;
  note: string | null;
  paymentMethod: LeadPaymentMethod;
  items: CreateLeadOrderItem[];
};

export type CreateLeadOrderRequest = CreateLeadOrderBody & {
  requestId: string;
};

export type CreatedOrderResponse = {
  id: number;
  code: string;
};

export type LeadUpdateResult =
  | { status: "saved" }
  | { status: "invalid"; errors: Record<string, string[]> }
  | {
      status: "signedOut" | "forbidden" | "notFound" | "outdated" | "failed";
    };

export type CreateLeadOrderResult =
  | { status: "saved"; data: CreatedOrderResponse }
  | { status: "invalid"; errors: Record<string, string[]> }
  | { status: "alreadyConverted" }
  | { status: "conflict" }
  | {
      status: "signedOut" | "forbidden" | "notFound" | "outdated" | "failed";
    };

export type SearchOrderProductsResult =
  { status: "ok"; items: OrderProduct[] } | { status: "signedOut" | "failed" };
