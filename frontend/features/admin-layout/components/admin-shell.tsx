import Link from "next/link";
import type { ReactNode } from "react";

import { ROLE_LABELS, type Role } from "@/lib/auth/roles";

import { AdminMenu } from "./admin-menu";

type AdminShellProps = {
  email: string;
  roles: Role[];
  signOutButton: ReactNode;
  children: ReactNode;
};

export function AdminShell({
  email,
  roles,
  signOutButton,
  children,
}: AdminShellProps) {
  const roleLabels = roles.map((role) => ROLE_LABELS[role]).join(", ");

  return (
    <div className="flex min-h-dvh flex-col bg-background md:grid md:grid-cols-[15rem_minmax(0,1fr)] md:grid-rows-[auto_1fr]">
      <header className="flex min-w-0 items-center justify-between gap-3 border-b bg-background px-4 py-3 md:col-start-2 md:row-start-1 md:px-6">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{email}</p>
          {roleLabels && (
            <p className="truncate text-xs text-muted-foreground">
              {roleLabels}
            </p>
          )}
        </div>
        <div className="shrink-0">{signOutButton}</div>
      </header>

      <aside className="min-w-0 border-b bg-sidebar text-sidebar-foreground md:col-start-1 md:row-span-2 md:row-start-1 md:w-60 md:border-r md:border-b-0">
        <div className="hidden h-15.25 items-center border-b border-sidebar-border px-4 md:flex">
          <Link
            href="/admin"
            className="text-base font-semibold tracking-tight"
          >
            Quản trị EShop
          </Link>
        </div>
        <div className="overflow-x-auto px-2 py-2 md:overflow-x-visible md:p-3">
          <AdminMenu roles={roles} />
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 md:col-start-2 md:row-start-2 md:p-6">
        {children}
      </main>
    </div>
  );
}
