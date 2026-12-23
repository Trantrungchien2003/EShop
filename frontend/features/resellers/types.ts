export type Reseller = {
  userId: number;
  email: string;
  fullName: string | null;
  createdAt: string | null;
  resellerLevel: 1 | 2 | 3 | null;
};
export type ResellerPage = {
  items: Reseller[];
  totalCount: number;
  page: number;
  pageSize: number;
};
