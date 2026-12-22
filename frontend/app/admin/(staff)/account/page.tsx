import type { Metadata } from "next";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { ChangePasswordForm } from "@/features/auth/components/change-password-form";
import { requireStaff } from "@/lib/auth/current-user";

export const metadata: Metadata = { title: "Tài khoản của tôi" };

export default function AccountPage() {
  return (
    <RoleGate allowed={["Sales", "Warehouse"]}>
      <Account />
    </RoleGate>
  );
}

async function Account() {
  const { email, roles } = await requireStaff();
  return <ChangePasswordForm email={email} roles={roles} />;
}
