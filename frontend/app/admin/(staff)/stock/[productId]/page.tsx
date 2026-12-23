import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { StockDetailView } from "@/features/stock/components/stock-detail-view";
import {
  readMovementsPage,
  STOCK_PATH,
  toMovementsApiQueryString,
  toMovementsQueryString,
} from "@/features/stock/stock-filters";
import type { StockMovementsPage } from "@/features/stock/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Lịch sử tồn kho" };

type StockDetailPageProps = PageProps<"/admin/stock/[productId]">;

export default function AdminStockDetailPage({
  params,
  searchParams,
}: StockDetailPageProps) {
  return (
    <RoleGate allowed={["Warehouse"]}>
      <StockDetailContent params={params} searchParams={searchParams} />
    </RoleGate>
  );
}

async function StockDetailContent({
  params,
  searchParams,
}: Pick<StockDetailPageProps, "params" | "searchParams">) {
  const { productId } = await params;
  if (!/^[1-9]\d{0,8}$/.test(productId)) notFound();

  const page = readMovementsPage(await searchParams);
  const data = await getFromApi<StockMovementsPage>(
    `/api/admin/stock/${encodeURIComponent(productId)}/movements${toMovementsApiQueryString(page)}`,
  );
  if (!data) notFound();

  const lastPage = Math.max(
    1,
    data.pageSize > 0 ? Math.ceil(data.total / data.pageSize) : 1,
  );
  if (page > lastPage) {
    redirect(`${STOCK_PATH}/${productId}${toMovementsQueryString(lastPage)}`);
  }

  return <StockDetailView data={data} />;
}
