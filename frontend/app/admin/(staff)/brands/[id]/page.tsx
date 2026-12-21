import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { BrandForm } from "@/features/brands/components/brand-form";
import type { Brand } from "@/features/brands/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Sửa thương hiệu" };

type EditBrandPageProps = PageProps<"/admin/brands/[id]">;

export default function EditBrandPage({ params }: EditBrandPageProps) {
  return (
    <RoleGate>
      <EditBrand params={params} />
    </RoleGate>
  );
}

async function EditBrand({ params }: Pick<EditBrandPageProps, "params">) {
  const { id } = await params;
  const brand = await getFromApi<Brand>(
    `/api/admin/brands/${encodeURIComponent(id)}`,
  );
  if (!brand) notFound();
  return <BrandForm brand={brand} />;
}
