export type AdminReview = {
  id: number;
  productId: number;
  productName: string;
  productSku: string;
  customerEmail: string;
  displayName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  isHidden: boolean;
  hiddenNote: string | null;
  hiddenAt: string | null;
  version: string;
};
export type ReviewPage = {
  items: AdminReview[];
  totalCount: number;
  page: number;
  pageSize: number;
};
