import type { Dictionary } from "@/lib/i18n/get-dictionary";

export type AccountLabels = Dictionary["account"] & {
  home: string;
  breadcrumbNav: string;
};
