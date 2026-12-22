export type PolicySlug =
  "warranty" | "returns" | "shipping-payment" | "privacy";

export type ContentSection = {
  heading: string;
  paragraphs: readonly string[];
  items?: readonly string[];
};

export type ContentLink = {
  subPath: string;
  label: string;
};

export type StoreContactLabels = {
  address: string;
  phone: string;
  zalo: string;
  whatsApp: string;
  email: string;
  taxCode: string;
  chatZalo: string;
  chatWhatsApp: string;
};

export type PolicyPageContent = {
  slug: PolicySlug;
  title: string;
  description: string;
  breadcrumb: string;
  intro: string;
  sections: readonly ContentSection[];
  relatedLinks: readonly ContentLink[];
  contactHeading: string;
  contactIntro: string;
  contactPageLinkLabel: string;
  lastUpdated: string;
};

export type AboutPageContent = {
  title: string;
  description: string;
  breadcrumb: string;
  intro: string;
  sections: readonly ContentSection[];
  categoriesHeading: string;
  categoriesDescription: string;
  categoriesNavLabel: string;
  contactHeading: string;
  contactDescription: string;
  contactLinkLabel: string;
  quoteLinkLabel: string;
};

export type ContactPageContent = {
  title: string;
  description: string;
  breadcrumb: string;
  intro: string;
  detailsHeading: string;
  emptyStoreNotice: string;
  formHeading: string;
  formDescription: string;
  quoteLinkLabel: string;
};

export type SiteContentBundle = {
  contactLabels: StoreContactLabels;
  policies: Record<PolicySlug, PolicyPageContent>;
  about: AboutPageContent;
  contact: ContactPageContent;
};
