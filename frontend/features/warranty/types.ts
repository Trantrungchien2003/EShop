import type { Dictionary } from "@/lib/i18n/get-dictionary";

export type WarrantyLookupInfo = {
  serialNumber: string;
  sku: string;
  productName: string;
  startDate: string;
  endDate: string;
  isCovered: boolean;
};

export type WarrantyCheckLabels = Dictionary["warrantyCheck"] & {
  home: string;
  breadcrumbNav: string;
};
