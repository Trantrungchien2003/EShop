"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { Role } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";

import { getActiveMenuHref, getMenuItems } from "../menu-items";

export function AdminMenu({ roles }: { roles: Role[] }) {
  const pathname = usePathname();
  const items = getMenuItems(roles);
  const activeHref = getActiveMenuHref(pathname, items);

  return (
    <nav aria-label="Menu quản trị">
      <ul className="flex flex-row gap-1 md:flex-col">
        {items.map((item) => {
          const Icon = item.icon;
          const current = item.href === activeHref;

          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "relative flex min-h-10 items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:min-h-0",
                  current
                    ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-(--admin-glow) before:absolute before:inset-y-1.5 before:left-0 before:w-0.75 before:rounded-full before:bg-primary max-md:before:hidden"
                    : "text-sidebar-foreground/75 hover:bg-white/5 hover:text-sidebar-accent-foreground",
                )}
              >
                <Icon
                  className={cn("size-4 shrink-0", current && "text-primary")}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
