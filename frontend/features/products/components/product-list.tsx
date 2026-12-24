import Image from "next/image";
import Link from "next/link";

import { Pagination } from "@/components/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPrice } from "@/lib/format-price";

import {
  PRODUCTS_PATH,
  toQueryString,
  type ProductFilters,
} from "../product-filters";
import type { Option, ProductPage } from "../types";
import { ProductFilterForm } from "./product-filter-form";

type ProductListProps = {
  products: ProductPage;
  filters: ProductFilters;
  categories: Option[];
  brands: Option[];
};

export function ProductList({
  products,
  filters,
  categories,
  brands,
}: ProductListProps) {
  const hasFilters = Boolean(
    filters.search || filters.categoryId || filters.brandId || filters.isActive,
  );
  const pageCount =
    products.pageSize > 0
      ? Math.ceil(products.totalCount / products.pageSize)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-2xl font-semibold">Sản phẩm</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={`${PRODUCTS_PATH}/import`} />}
          >
            Nhập từ Excel
          </Button>
          <Button
            nativeButton={false}
            render={<Link href={`${PRODUCTS_PATH}/new`} />}
          >
            Thêm sản phẩm
          </Button>
        </div>
      </div>

      <ProductFilterForm
        filters={filters}
        categories={categories}
        brands={brands}
      />

      <p className="text-sm text-muted-foreground">
        {products.totalCount} sản phẩm
      </p>

      {products.items.length === 0 ? (
        <p className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          {hasFilters
            ? "Không tìm thấy sản phẩm phù hợp."
            : "Chưa có sản phẩm nào."}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sản phẩm</TableHead>
              <TableHead>Danh mục</TableHead>
              <TableHead>Giá</TableHead>
              <TableHead>Tồn kho</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">Thao tác</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.items.map((product) => (
              <TableRow key={product.id}>
                <TableCell className="min-w-52 whitespace-normal">
                  <div className="flex items-center gap-3">
                    {product.imageUrl ? (
                      <Image
                        src={product.imageUrl}
                        alt=""
                        width={48}
                        height={48}
                        className="size-12 shrink-0 rounded-md bg-muted object-contain"
                      />
                    ) : (
                      <div
                        className="size-12 shrink-0 rounded-md bg-muted"
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="font-medium">{product.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {product.sku}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>{product.categoryName}</TableCell>
                <TableCell>
                  {product.isQuoteOnly ||
                  product.priceVnd === null ||
                  product.priceUsd === null ? (
                    <span className="text-muted-foreground">Báo giá</span>
                  ) : (
                    <>
                      <div>{formatPrice(product.priceVnd, "VND")}</div>
                      <div className="text-xs text-muted-foreground">
                        {formatPrice(product.priceUsd, "USD")}
                      </div>
                    </>
                  )}
                </TableCell>
                <TableCell>
                  {product.stock === 0 ? (
                    <span className="text-destructive">Hết hàng</span>
                  ) : (
                    product.stock
                  )}
                </TableCell>
                <TableCell>
                  {product.isActive ? (
                    <Badge
                      variant="outline"
                      className="border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
                    >
                      Hiển thị
                    </Badge>
                  ) : (
                    <Badge variant="secondary">Đã ẩn</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="outline"
                    size="sm"
                    nativeButton={false}
                    render={
                      <Link
                        href={`${PRODUCTS_PATH}/${product.id}`}
                        aria-label={`Sửa ${product.sku}`}
                      />
                    }
                  >
                    Sửa
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Pagination
        page={products.page}
        pageCount={pageCount}
        getHref={(page) =>
          `${PRODUCTS_PATH}${toQueryString({ ...filters, page })}`
        }
      />
    </div>
  );
}
