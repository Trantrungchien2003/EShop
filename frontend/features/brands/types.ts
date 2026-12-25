export type Brand = {
  id: number;
  name: string;
  slug: string;
  isActive: boolean;
  /** Served from /api/files; null until a logo is uploaded. */
  logoUrl: string | null;
};
