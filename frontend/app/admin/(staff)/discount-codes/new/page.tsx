import type { Metadata } from "next";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { DiscountCodeForm } from "@/features/discount-codes/components/discount-code-form";

export const metadata: Metadata = { title: "Tạo mã giảm giá" };

export default function NewDiscountCodePage() {
  return (
    <RoleGate>
      <DiscountCodeForm />
    </RoleGate>
  );
}
