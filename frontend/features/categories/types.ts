export type CategoryText = {
  name: string;
  slug: string;
};

export type Category = {
  id: number;
  sortOrder: number;
  isActive: boolean;
  vi: CategoryText;
  en: CategoryText;
};
