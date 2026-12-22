import type { Dictionary } from "@/lib/i18n/get-dictionary";

export type CompareLabels = Omit<Dictionary["compare"], "tray"> & {
  home: string;
  breadcrumbNav: string;
  quoteOnly: string;
  originalPrice: string;
  cartFullError: string;
  cartStorageError: string;
};
