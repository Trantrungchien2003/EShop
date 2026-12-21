import { Suspense, type ReactNode } from "react";

import { AdminShell } from "@/features/admin-layout/components/admin-shell";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { requireStaff } from "@/lib/auth/current-user";

type StaffLayoutProps = { children: ReactNode };

export default function StaffLayout({ children }: StaffLayoutProps) {
  return (
    <Suspense fallback={<p className="p-6">Đang tải…</p>}>
      <StaffArea>{children}</StaffArea>
    </Suspense>
  );
}

async function StaffArea({ children }: StaffLayoutProps) {
  const { email, roles } = await requireStaff();
  return (
    <AdminShell email={email} roles={roles} signOutButton={<SignOutButton />}>
      {children}
    </AdminShell>
  );
}
