export type AdminQuestion = {
  id: number;
  productId: number;
  productName: string;
  productSku: string;
  askerName: string;
  email: string | null;
  question: string;
  language: "vi" | "en";
  createdAt: string;
  status: "pending" | "answered" | "rejected";
  answer: string | null;
  answeredAt: string | null;
  version: string;
};
export type QuestionPage = {
  items: AdminQuestion[];
  totalCount: number;
  page: number;
  pageSize: number;
};
