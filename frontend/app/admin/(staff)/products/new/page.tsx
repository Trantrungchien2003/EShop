import type { Metadata } from "next";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { ProductForm } from "@/features/products/components/product-form";

import { getFormOptions } from "../get-options";

export const metadata: Metadata = { title: "Thêm sản phẩm" };

export default function NewProductPage() {
  return (
    <RoleGate>
      <NewProduct />
    </RoleGate>
  );
}

async function NewProduct() {
  return <ProductForm {...await getFormOptions()} />;
}
