import { AdminDeleteButton } from "@/components/admin-delete-button";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { ProductAccessories } from "@/features/products/components/product-accessories";
import { ProductDownloads } from "@/features/products/components/product-downloads";
import { ProductForm } from "@/features/products/components/product-form";
import { ProductImages } from "@/features/products/components/product-images";
import type { Product } from "@/features/products/types";
import { getFromApi } from "@/lib/api/server-api";

import { getFormOptions } from "../get-options";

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
    getFormOptions(),
  ]);
  if (!product) notFound();
  return (
    <div className="space-y-6">
      <ProductForm product={product} {...options} />
      <div className="max-w-3xl space-y-6">
        <ProductImages productId={product.id} images={product.images} />
        <ProductDownloads
          productId={product.id}
          downloads={product.downloads}
        />
        <ProductAccessories
          productId={product.id}
          accessories={product.accessories}
        />
      </div>
      <AdminDeleteButton
        resource="products"
        id={product.id}
        confirmation={`Xóa sản phẩm “${product.vi.name}”?`}
      />
    </div>
  );
}
