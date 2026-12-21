export type PublicStoreInfo = {
  storeName: string | null;
  address: {
    vi: string | null;
    en: string | null;
  };
  phone: string | null;
  zaloPhone: string | null;
  whatsAppPhone: string | null;
  email: string | null;
  taxCode: string | null;
  acceptsBankTransfer: boolean;
};
