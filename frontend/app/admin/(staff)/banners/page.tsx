import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { BannerList } from "@/features/banners/components/banner-list";
import {
  BANNERS_PATH,
  readBannerFilters,
  toQueryString,
} from "@/features/banners/banner-filters";
import type { BannerPage } from "@/features/banners/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Banner" };

type BannersPageProps = PageProps<"/admin/banners">;

export default function BannersPage({ searchParams }: BannersPageProps) {
  return (
    <RoleGate>
      <Banners searchParams={searchParams} />
    </RoleGate>
  );
}

async function Banners({
  searchParams,
}: Pick<BannersPageProps, "searchParams">) {
  const filters = readBannerFilters(await searchParams);
  const data = await getFromApi<BannerPage>(
    `/api/admin/banners${toQueryString(filters)}`,
  );
  if (!data) {
    throw new Error("The banner list is missing in the API.");
  }

  const lastPage = Math.max(1, Math.ceil(data.totalCount / data.pageSize));
  if (filters.page > lastPage) {
    redirect(BANNERS_PATH + toQueryString({ ...filters, page: lastPage }));
  }

  return <BannerList data={data} filters={filters} />;
}
