import type { Dictionary } from "@/lib/i18n/get-dictionary";

export type OrderTrackingLabels = Dictionary["orderTracking"] & {
  home: string;
  breadcrumbNav: string;
  originalPrice: string;
};

export type OrderCompleteLabels = Dictionary["orderComplete"] & {
  home: string;
  breadcrumbNav: string;
  originalPrice: string;
  tracking: Dictionary["orderTracking"];
  account: Pick<Dictionary["account"], "orderSaved" | "viewInAccount">;
};

export type PaymentResultLabels = Dictionary["paymentResult"] & {
  home: string;
  breadcrumbNav: string;
};
