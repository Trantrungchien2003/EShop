/** The staff roles of the API. Customers have no role. */
export type Role = "Administrator" | "Sales" | "Warehouse";

export type CurrentUser = {
  id: number;
  email: string;
  roles: Role[];
};

export const ROLE_LABELS: Record<Role, string> = {
  Administrator: "Quản trị viên",
  Sales: "Nhân viên bán hàng",
  Warehouse: "Kho và kỹ thuật",
};

/** Like [StaffOnly(...)] in the API: administrators are always allowed. */
export function hasAnyRole(roles: Role[], allowed: Role[]): boolean {
  return roles.some(
    (role) => role === "Administrator" || allowed.includes(role),
  );
}
