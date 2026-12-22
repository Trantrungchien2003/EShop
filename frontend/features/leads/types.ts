import type { Dictionary } from "@/lib/i18n/get-dictionary";

export type LeadSource = "quoteForm" | "consultationForm" | "chat";

export type LeadProductSummary = {
  id: number;
  name: string;
  sku: string;
  slug: string;
  imageUrl: string | null;
};

export type CountryOption = {
  code: string;
  name: string;
};

export type LeadFormLabels = Dictionary["leads"];
