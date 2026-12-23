import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { ResellerList } from "@/features/resellers/components/reseller-list";
import {
  RESELLERS_PATH,
  readResellerFilters,
  toQueryString,
} from "@/features/resellers/reseller-filters";
import type { ResellerPage } from "@/features/resellers/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Đại lý" };

type ResellersPageProps = PageProps<"/admin/resellers">;

export default function ResellersPage({ searchParams }: ResellersPageProps) {
  return (
    <RoleGate>
      <Resellers searchParams={searchParams} />
    </RoleGate>
  );
}

async function Resellers({
  searchParams,
}: Pick<ResellersPageProps, "searchParams">) {
  const filters = readResellerFilters(await searchParams);
  const data = await getFromApi<ResellerPage>(
    `/api/admin/resellers${toQueryString(filters)}`,
  );
  if (!data) {
    throw new Error("Không tải được danh sách đại lý.");
  }

  const lastPage = Math.max(1, Math.ceil(data.totalCount / data.pageSize));
  if (filters.page > lastPage) {
    redirect(RESELLERS_PATH + toQueryString({ ...filters, page: lastPage }));
  }

  return <ResellerList data={data} filters={filters} />;
}
