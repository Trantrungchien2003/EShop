import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { ProductList } from "@/features/products/components/product-list";
import {
  PRODUCTS_PATH,
  readProductFilters,
  toQueryString,
} from "@/features/products/product-filters";
import type { ProductPage } from "@/features/products/types";
import { getFromApi } from "@/lib/api/server-api";

import { getOptions } from "./get-options";

export const metadata: Metadata = { title: "Sản phẩm" };

type ProductsPageProps = PageProps<"/admin/products">;

export default function ProductsPage({ searchParams }: ProductsPageProps) {
  return (
    <RoleGate>
      <Products searchParams={searchParams} />
    </RoleGate>
  );
}

async function Products({
  searchParams,
}: Pick<ProductsPageProps, "searchParams">) {
  const filters = readProductFilters(await searchParams);
  const [products, options] = await Promise.all([
    getFromApi<ProductPage>(`/api/admin/products${toQueryString(filters)}`),
    getOptions(),
  ]);
  if (!products) throw new Error("The product list is missing in the API.");

  // Happens after products are hidden or filtered while a later page is open.
  const lastPage = Math.max(
    1,
    Math.ceil(products.totalCount / products.pageSize),
  );
  if (filters.page > lastPage) {
    redirect(PRODUCTS_PATH + toQueryString({ ...filters, page: lastPage }));
  }
  return <ProductList products={products} filters={filters} {...options} />;
}
