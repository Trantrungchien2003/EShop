import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { DiscountList } from "@/features/discounts/components/discount-list";
import {
  DISCOUNTS_PATH,
  readDiscountFilters,
  toApiQueryString,
  toQueryString,
} from "@/features/discounts/discount-filters";
import type { DiscountPage } from "@/features/discounts/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Khuyến mãi" };

type DiscountsPageProps = PageProps<"/admin/discounts">;

export default function DiscountsPage({ searchParams }: DiscountsPageProps) {
  return (
    <RoleGate>
      <Discounts searchParams={searchParams} />
    </RoleGate>
  );
}

async function Discounts({
  searchParams,
}: Pick<DiscountsPageProps, "searchParams">) {
  const filters = readDiscountFilters(await searchParams);
  const discounts = await getFromApi<DiscountPage>(
    `/api/admin/discounts${toApiQueryString(filters)}`,
  );
  if (!discounts) throw new Error("The discount list is missing in the API.");

  // Happens after a sale ends or is deleted while a later page is open.
  const lastPage = Math.max(
    1,
    Math.ceil(discounts.totalCount / discounts.pageSize),
  );
  if (filters.page > lastPage) {
    redirect(DISCOUNTS_PATH + toQueryString({ ...filters, page: lastPage }));
  }
  return <DiscountList discounts={discounts} filters={filters} />;
}
