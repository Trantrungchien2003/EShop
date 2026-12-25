import type { OrderStatus, PaymentStatus } from "@/lib/orders/types";

/** The signed-in customer, as GET /api/account/me answers. */
export type Customer = {
  resellerLevel: number | null;
  fullName: string;
  email: string;
  phone: string | null;
  emailConfirmed: boolean;
};

/** One order in the customer's history, newest first from GET /api/account/orders. */
export type CustomerOrderSummary = {
  code: string;
  createdAt: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  currency: "vnd" | "usd";
  total: number;
  /** Units of all products together. */
  quantity: number;
  productNames: string[];
};
