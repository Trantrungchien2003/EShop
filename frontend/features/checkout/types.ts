import type { Dictionary } from "@/lib/i18n/get-dictionary";

export type CheckoutLabels = Dictionary["checkout"] & {
  home: string;
  cart: string;
  breadcrumbNav: string;
  originalPrice: string;
  tierNote: string;
  resellerNote: string;
  deliverTo: string;
  regionVn: string;
  account: Pick<
    Dictionary["account"],
    "checkoutSignedIn" | "checkoutGuest" | "checkoutSignInLink"
  >;
};
