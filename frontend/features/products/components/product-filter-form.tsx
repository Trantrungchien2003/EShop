import Form from "next/form";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";

import {
  PRODUCTS_PATH,
  toQueryString,
  type ProductFilters,
} from "../product-filters";
import type { Option } from "../types";

type ProductFilterFormProps = {
  filters: ProductFilters;
  categories: Option[];
  brands: Option[];
};

export function ProductFilterForm({
  filters,
  categories,
  brands,
}: ProductFilterFormProps) {
  const hasFilters = Boolean(
    filters.search || filters.categoryId || filters.brandId || filters.isActive,
  );

  return (
    <Form
      key={toQueryString(filters)}
      action={PRODUCTS_PATH}
      className="flex flex-wrap items-center gap-2"
    >
      <Input
        type="search"
        name="search"
        defaultValue={filters.search}
        maxLength={100}
        placeholder="Tìm theo tên hoặc mã"
        aria-label="Tìm sản phẩm"
        className="min-w-48 flex-1 sm:max-w-xs"
      />

      <NativeSelect
        name="categoryId"
        defaultValue={filters.categoryId}
        aria-label="Lọc theo danh mục"
      >
        <NativeSelectOption value="">Tất cả danh mục</NativeSelectOption>
        {categories.map((category) => (
          <NativeSelectOption key={category.id} value={String(category.id)}>
            {category.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>

      <NativeSelect
        name="brandId"
        defaultValue={filters.brandId}
        aria-label="Lọc theo thương hiệu"
      >
        <NativeSelectOption value="">Tất cả thương hiệu</NativeSelectOption>
        {brands.map((brand) => (
          <NativeSelectOption key={brand.id} value={String(brand.id)}>
            {brand.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>

      <NativeSelect
        name="isActive"
        defaultValue={filters.isActive}
        aria-label="Lọc theo trạng thái"
      >
        <NativeSelectOption value="">Tất cả trạng thái</NativeSelectOption>
        <NativeSelectOption value="true">Đang hiển thị</NativeSelectOption>
        <NativeSelectOption value="false">Đã ẩn</NativeSelectOption>
      </NativeSelect>

      <Button type="submit">Tìm</Button>

      {hasFilters && (
        <Button
          variant="ghost"
          nativeButton={false}
          render={<Link href={PRODUCTS_PATH} />}
        >
          Xóa bộ lọc
        </Button>
      )}
    </Form>
  );
}
