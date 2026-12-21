import type { Metadata } from "next";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { ProductImportScreen } from "@/features/products/components/product-import";

export const metadata: Metadata = { title: "Nhập sản phẩm" };

export default function ImportProductsPage() {
  return (
    <RoleGate>
      <ProductImportScreen />
    </RoleGate>
  );
}
