import type { Metadata } from "next";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { StoreSettingsForm } from "@/features/store-settings/components/store-settings-form";
import {
  EMPTY_ADMIN_STORE_SETTINGS,
  type AdminStoreSettings,
} from "@/features/store-settings/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Thông tin cửa hàng" };

export default function StoreSettingsPage() {
  return (
    <RoleGate>
      <StoreSettings />
    </RoleGate>
  );
}

async function StoreSettings() {
  const settings = await getFromApi<AdminStoreSettings>("/api/admin/store");
  return (
    <StoreSettingsForm
      initialSettings={settings ?? EMPTY_ADMIN_STORE_SETTINGS}
    />
  );
}
