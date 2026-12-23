import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { StockList } from "@/features/stock/components/stock-list";
import {
  readStockFilters,
  STOCK_PATH,
  toStockApiQueryString,
  toStockQueryString,
} from "@/features/stock/stock-filters";
import type { StockPage } from "@/features/stock/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Kho hàng" };

type StockPageProps = PageProps<"/admin/stock">;

export default function AdminStockPage({ searchParams }: StockPageProps) {
  return (
    <RoleGate allowed={["Warehouse"]}>
      <StockContent searchParams={searchParams} />
    </RoleGate>
  );
}

async function StockContent({
  searchParams,
}: Pick<StockPageProps, "searchParams">) {
  const filters = readStockFilters(await searchParams);
  const stock = await getFromApi<StockPage>(
    `/api/admin/stock${toStockApiQueryString(filters)}`,
  );
  if (!stock) {
    throw new Error("The stock list is missing in the API.");
  }

  const lastPage = Math.max(
    1,
    stock.pageSize > 0 ? Math.ceil(stock.total / stock.pageSize) : 1,
  );
  if (filters.page > lastPage) {
    redirect(STOCK_PATH + toStockQueryString({ ...filters, page: lastPage }));
  }

  return <StockList stock={stock} filters={filters} />;
}
