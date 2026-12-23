export type StockItem = {
  productId: number;
  sku: string;
  name: string;
  stock: number;
  isActive: boolean;
};

export type StockPage = {
  items: StockItem[];
  total: number;
  page: number;
  pageSize: number;
};

export type StockMovementKind =
  | "opening"
  | "receipt"
  | "removal"
  | "correction"
  | "orderConfirmed"
  | "orderCancelled";

export type StockRemovalReason =
  "damaged" | "lost" | "returnedToSupplier" | "other";

export type StockMovementProduct = {
  productId: number;
  sku: string;
  name: string;
  stock: number;
};

export type StockMovement = {
  id: number;
  quantity: number;
  kind: StockMovementKind;
  reason: StockRemovalReason | null;
  note: string | null;
  orderCode: string | null;
  userEmail: string | null;
  stockAfter: number;
  createdAt: string;
};

export type StockMovementsPage = {
  product: StockMovementProduct;
  items: StockMovement[];
  total: number;
  page: number;
  pageSize: number;
};

export type StockChangeResponse = {
  productId: number;
  stock: number;
};
