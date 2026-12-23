import type { Metadata } from "next";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { BannerForm } from "@/features/banners/components/banner-form";

export const metadata: Metadata = { title: "Tạo banner" };

export default function NewBannerPage() {
  return (
    <RoleGate>
      <BannerForm />
    </RoleGate>
  );
}
