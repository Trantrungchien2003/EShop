import type { ApiCurrency } from "@/lib/format-price";
import type { OrderStatus } from "@/lib/orders/types";
type Account = {
  id: number;
  email: string;
  fullName: string | null;
  phone: string | null;
  createdAt: string | null;
  resellerLevel: number | null;
  isLocked: boolean;
  orderCount: number;
};
export type AccountPage = {
  items: Account[];
  page: number;
  pageSize: number;
  totalCount: number;
};
export type AccountDetail = Account & {
  concurrencyStamp: string;
  lockedUntil: string | null;
  orders: {
    id: number;
    code: string;
    createdAt: string;
    status: OrderStatus;
    total: number;
    currency: ApiCurrency;
  }[];
};
