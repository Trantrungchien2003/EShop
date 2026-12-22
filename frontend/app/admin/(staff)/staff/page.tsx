import type { Metadata } from "next";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { StaffManagement } from "@/features/staff/components/staff-management";
import type { StaffAccount } from "@/features/staff/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Nhân viên" };

export default function StaffPage() {
  return (
    <RoleGate>
      <Staff />
    </RoleGate>
  );
}

async function Staff() {
  const accounts = await getFromApi<StaffAccount[]>("/api/admin/staff");
  return <StaffManagement accounts={accounts ?? []} />;
}
