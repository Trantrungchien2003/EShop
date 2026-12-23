import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { RepairList } from "@/features/admin-repairs/components/repair-list";
import {
  readRepairFilters,
  REPAIRS_PATH,
  toRepairApiQueryString,
  toRepairQueryString,
} from "@/features/admin-repairs/repair-filters";
import type { AdminRepairPage } from "@/features/admin-repairs/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Phiếu sửa chữa" };

type RepairsPageProps = PageProps<"/admin/repairs">;

export default function AdminRepairsPage({ searchParams }: RepairsPageProps) {
  return (
    <RoleGate allowed={["Sales", "Warehouse"]}>
      <RepairsContent searchParams={searchParams} />
    </RoleGate>
  );
}

async function RepairsContent({
  searchParams,
}: Pick<RepairsPageProps, "searchParams">) {
  const filters = readRepairFilters(await searchParams);
  const repairs = await getFromApi<AdminRepairPage>(
    `/api/admin/repairs${toRepairApiQueryString(filters)}`,
  );
  if (!repairs) {
    throw new Error("The repair list is missing in the API.");
  }

  const lastPage = Math.max(
    1,
    repairs.pageSize > 0 ? Math.ceil(repairs.total / repairs.pageSize) : 1,
  );
  if (filters.page > lastPage) {
    redirect(
      REPAIRS_PATH + toRepairQueryString({ ...filters, page: lastPage }),
    );
  }

  return <RepairList repairs={repairs} filters={filters} />;
}
