import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { ProductForm } from "@/features/products/components/product-form";
import type { Product } from "@/features/products/types";
import { getFromApi } from "@/lib/api/server-api";

import { getOptions } from "../get-options";

export const metadata: Metadata = { title: "Sửa sản phẩm" };

type EditProductPageProps = PageProps<"/admin/products/[id]">;

export default function EditProductPage({ params }: EditProductPageProps) {
  return (
    <RoleGate>
      <EditProduct params={params} />
    </RoleGate>
  );
}

async function EditProduct({ params }: Pick<EditProductPageProps, "params">) {
  const { id } = await params;
  const [product, options] = await Promise.all([
    getFromApi<Product>(`/api/admin/products/${encodeURIComponent(id)}`),
    getOptions(),
  ]);
  if (!product) notFound();
  return <ProductForm product={product} {...options} />;
}
