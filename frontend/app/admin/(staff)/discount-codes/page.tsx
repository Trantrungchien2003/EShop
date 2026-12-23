import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { DiscountCodeList } from "@/features/discount-codes/components/discount-code-list";
import {
  DISCOUNT_CODES_PATH,
  readDiscountCodeFilters,
  toQueryString,
} from "@/features/discount-codes/discount-code-filters";
import type { DiscountCodePage } from "@/features/discount-codes/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Mã giảm giá" };

type DiscountCodesPageProps = PageProps<"/admin/discount-codes">;

export default function DiscountCodesPage({
  searchParams,
}: DiscountCodesPageProps) {
  return (
    <RoleGate>
      <DiscountCodes searchParams={searchParams} />
    </RoleGate>
  );
}

async function DiscountCodes({
  searchParams,
}: Pick<DiscountCodesPageProps, "searchParams">) {
  const filters = readDiscountCodeFilters(await searchParams);
  const data = await getFromApi<DiscountCodePage>(
    `/api/admin/discount-codes${toQueryString(filters)}`,
  );
  if (!data) {
    throw new Error("The discount code list is missing in the API.");
  }

  const lastPage = Math.max(1, Math.ceil(data.total / data.pageSize));
  if (filters.page > lastPage) {
    redirect(
      DISCOUNT_CODES_PATH + toQueryString({ ...filters, page: lastPage }),
    );
  }

  return <DiscountCodeList data={data} filters={filters} />;
}
