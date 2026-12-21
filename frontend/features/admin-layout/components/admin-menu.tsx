"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { Role } from "@/lib/auth/roles";

import { getMenuItems } from "../menu-items";

function isCurrent(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminMenu({ roles }: { roles: Role[] }) {
  const pathname = usePathname();
  const items = getMenuItems(roles);

  return (
    <nav aria-label="Menu quản trị">
      <ul className="flex flex-row gap-1 md:flex-col">
        {items.map((item) => {
          const Icon = item.icon;
          const current = isCurrent(pathname, item.href);

          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={
                  current
                    ? "flex items-center gap-2 rounded-md bg-sidebar-accent px-3 py-2 text-sm font-medium whitespace-nowrap text-sidebar-accent-foreground transition-colors"
                    : "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                }
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
