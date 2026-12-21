import type { Metadata } from "next";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { BrandForm } from "@/features/brands/components/brand-form";

export const metadata: Metadata = { title: "Thêm thương hiệu" };

export default function NewBrandPage() {
  return (
    <RoleGate>
      <BrandForm />
    </RoleGate>
  );
}
