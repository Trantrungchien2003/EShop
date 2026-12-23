export type PendingSerialOrderItem = {
  itemId: number;
  productId: number;
  sku: string;
  name: string;
  quantity: number;
  serialNumbers: string[];
};

export type PendingSerialOrder = {
  orderId: number;
  code: string;
  version: string;
  createdAt: string;
  items: PendingSerialOrderItem[];
};

export type PendingSerialOrdersPage = {
  items: PendingSerialOrder[];
  total: number;
  page: number;
  pageSize: number;
};

export type AssignSerialsResponse = {
  itemId: number;
  serialNumbers: string[];
  version: string;
};

export type SerialStatus = "inStock" | "sold" | "removed";

export type SerialWarrantyInfo = {
  startDate: string;
  endDate: string;
  isCovered: boolean;
};

export type SerialLookupResult = {
  serialNumber: string;
  productId: number;
  sku: string;
  productName: string;
  status: SerialStatus;
  orderId: number | null;
  orderCode: string | null;
  receivedAt: string;
  warranty: SerialWarrantyInfo | null;
};
