import type { ReactNode } from "react";

import { requireStaff } from "@/lib/auth/current-user";
import { hasAnyRole, type Role } from "@/lib/auth/roles";

import { FreshContent } from "@/components/fresh-content";
import { NoAccess } from "./no-access";

type RoleGateProps = {
  /** Roles that may see the page besides administrators. */
  allowed?: Role[];
  children: ReactNode;
};

/**
 * Wraps the content of an admin page. Load the data in a component inside it, not in the page itself, so nothing
 * is loaded for people without access.
 */
export async function RoleGate({ allowed = [], children }: RoleGateProps) {
  const { roles } = await requireStaff();
  if (!hasAnyRole(roles, allowed)) return <NoAccess />;
  return <FreshContent>{children}</FreshContent>;
}
