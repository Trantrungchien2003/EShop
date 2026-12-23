export type BannerStatus = "upcoming" | "running" | "ended" | "off";
type BannerBase = {
  id: number;
  startAt: string;
  endAt: string;
  sortOrder: number;
  isActive: boolean;
  imageUrl: string | null;
  status: BannerStatus;
};
type BannerText = {
  title: string;
  subtitle: string | null;
  linkPath: string | null;
};
export type BannerDetail = BannerBase & {
  vi: BannerText;
  en: BannerText;
  mobileImageUrl: string | null;
  version: string;
};
export type BannerPage = {
  items: (BannerBase & { viTitle: string })[];
  totalCount: number;
  page: number;
  pageSize: number;
};
