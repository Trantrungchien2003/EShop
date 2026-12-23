import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { AccountList } from "@/features/customer-accounts/components/account-list";
import {
  ACCOUNTS_PATH,
  readAccountFilters,
  toQueryString,
} from "@/features/customer-accounts/account-filters";
import type { AccountPage } from "@/features/customer-accounts/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Tài khoản khách" };

type AccountsPageProps = PageProps<"/admin/customer-accounts">;

export default function AccountsPage({ searchParams }: AccountsPageProps) {
  return (
    <RoleGate>
      <Accounts searchParams={searchParams} />
    </RoleGate>
  );
}

async function Accounts({
  searchParams,
}: Pick<AccountsPageProps, "searchParams">) {
  const filters = readAccountFilters(await searchParams);
  const data = await getFromApi<AccountPage>(
    `/api/admin/customer-accounts${toQueryString(filters)}`,
  );
  if (!data) {
    throw new Error("Không tải được danh sách tài khoản khách.");
  }

  const lastPage = Math.max(1, Math.ceil(data.totalCount / data.pageSize));
  if (filters.page > lastPage) {
    redirect(ACCOUNTS_PATH + toQueryString({ ...filters, page: lastPage }));
  }

  return <AccountList data={data} filters={filters} />;
}
