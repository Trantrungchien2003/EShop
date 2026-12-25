import type { ReactNode } from "react";

import { AchoenLogo } from "@/components/achoen-logo";
import { LogoLink } from "@/components/logo-link";
import { ThemeSwitch } from "@/components/theme-switch";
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
  const initial = email.trim().charAt(0).toUpperCase() || "?";

  return (
    <div className="flex min-h-dvh flex-col md:grid md:grid-cols-[15.5rem_minmax(0,1fr)] md:grid-rows-[auto_1fr]">
      <header className="flex min-w-0 items-center justify-between gap-3 border-b bg-background/85 px-4 py-3 backdrop-blur md:sticky md:top-0 md:z-20 md:col-start-2 md:row-start-1 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <LogoLink
            href="/admin"
            className="achoen-logo-trigger shrink-0 rounded-md focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none md:hidden"
          >
            <AchoenLogo autoPlay={false} className="h-8 w-auto" />
            <span className="sr-only">Tổng quan quản trị</span>
          </LogoLink>
          <span
            aria-hidden="true"
            className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary-text ring-1 ring-primary/30 sm:flex"
          >
            {initial}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{email}</p>
            {roleLabels && (
              <p className="truncate text-xs text-muted-foreground">
                {roleLabels}
              </p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeSwitch label="Giao diện tối" />
          {signOutButton}
        </div>
      </header>

      <aside className="min-w-0 border-b bg-sidebar text-sidebar-foreground md:sticky md:top-0 md:col-start-1 md:row-span-2 md:row-start-1 md:flex md:h-dvh md:flex-col md:border-r md:border-b-0 md:border-sidebar-border">
        <div className="hidden h-15.25 shrink-0 items-center border-b border-sidebar-border px-4 md:flex">
          <LogoLink
            href="/admin"
            className="achoen-logo-trigger flex items-center gap-2.5 rounded-md focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
          >
            <AchoenLogo autoPlay={false} className="h-9 w-auto" />
            <span className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Quản trị
            </span>
          </LogoLink>
        </div>
        <div className="overflow-x-auto px-2 py-2 md:min-h-0 md:flex-1 md:overflow-x-visible md:overflow-y-auto md:p-3">
          <AdminMenu roles={roles} />
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 md:col-start-2 md:row-start-2 md:p-6 lg:p-8">
        {children}
      </main>
    </div>
  );
}
