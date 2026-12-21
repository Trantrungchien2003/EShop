export type AdminStoreSettings = {
  storeName: string | null;
  addressVi: string | null;
  addressEn: string | null;
  phone: string | null;
  zaloPhone: string | null;
  whatsAppPhone: string | null;
  email: string | null;
  taxCode: string | null;
  notificationEmail: string | null;
  bankBin: string | null;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankAccountName: string | null;
};

export const EMPTY_ADMIN_STORE_SETTINGS: AdminStoreSettings = {
  storeName: null,
  addressVi: null,
  addressEn: null,
  phone: null,
  zaloPhone: null,
  whatsAppPhone: null,
  email: null,
  taxCode: null,
  notificationEmail: null,
  bankBin: null,
  bankName: null,
  bankAccountNumber: null,
  bankAccountName: null,
};
