export type DiscountStatus = "upcoming" | "running" | "ended";

export type Discount = {
  id: number;
  productId: number;
  sku: string;
  productName: string;
  imageUrl: string | null;
  percent: number;
  startAt: string;
  endAt: string;
  status: DiscountStatus;
  priceVnd: number | null;
  priceUsd: number | null;
  salePriceVnd: number | null;
  salePriceUsd: number | null;
};

export type DiscountPage = {
  items: Discount[];
  totalCount: number;
  page: number;
  pageSize: number;
};

export type PickableProduct = {
  id: number;
  sku: string;
  name: string;
  imageUrl: string | null;
  priceVnd: number | null;
  priceUsd: number | null;
  isQuoteOnly: boolean;
  isActive: boolean;
};

export type PickableProductPage = {
  items: PickableProduct[];
  totalCount: number;
  page: number;
  pageSize: number;
};

/** A category option for filtering products in the discount picker. */
export type CategoryOption = {
  id: number;
  label: string;
};
