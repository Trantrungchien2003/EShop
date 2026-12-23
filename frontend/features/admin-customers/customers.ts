import { formatVietnamDate, toVietnamInput } from "@/lib/vietnam-time";

export type Contact = { phone: string | null; email: string | null };
export type FollowUp = Contact & {
  id: number;
  name: string | null;
  text: string;
  followUpOn: string;
  isOverdue: boolean;
  version: string;
};
export type Note = {
  id: number;
  text: string;
  followUpOn: string | null;
  followUpDoneAt: string | null;
  createdByEmail: string;
  createdAt: string;
  updatedAt: string;
  version: string;
};

export function readCustomerFilters(
  params: Record<string, string | string[] | undefined>,
) {
  const search =
    typeof params.search === "string" ? params.search.trim().slice(0, 254) : "";
  const page =
    typeof params.page === "string" &&
    /^(?:[1-9]\d{0,4}|100000)$/.test(params.page)
      ? Number(params.page)
      : 1;
  return { search: search.length >= 2 ? search : "", page };
}
export function profileHref({ phone, email }: Contact) {
  return (
    "/admin/customers/profile?" +
    (phone
      ? "phone=" + encodeURIComponent(phone)
      : "email=" + encodeURIComponent(email ?? ""))
  );
}
export function followUpLabel(date: string, now: string) {
  const today = toVietnamInput(now).slice(0, 10);
  return date < today
    ? "Quá hạn"
    : date === today
      ? "Hôm nay"
      : formatVietnamDate(date);
}
