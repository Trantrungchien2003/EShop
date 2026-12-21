import type { Metadata } from "next";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { BrandTable } from "@/features/brands/components/brand-table";
import type { Brand } from "@/features/brands/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Thương hiệu" };

export default function BrandsPage() {
  return (
    <RoleGate>
      <Brands />
    </RoleGate>
  );
}

async function Brands() {
  const brands = await getFromApi<Brand[]>("/api/admin/brands");
  return <BrandTable brands={brands ?? []} />;
}
