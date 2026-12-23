import {
  BarChart3,
  Bot,
  FolderTree,
  KeyRound,
  LayoutDashboard,
  MessageSquareQuote,
  Package,
  Percent,
  ShoppingCart,
  Store,
  Tag,
  Users,
  Warehouse,
  type LucideIcon,
} from "lucide-react";

import { hasAnyRole, type Role } from "@/lib/auth/roles";

export type MenuItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Roles that see the item besides administrators, or "anyStaff". */
  allowed: Role[] | "anyStaff";
};

export const MENU_ITEMS: MenuItem[] = [
  {
    href: "/admin",
    label: "Tổng quan",
    icon: LayoutDashboard,
    allowed: "anyStaff",
  },
  {
    href: "/admin/orders",
    label: "Đơn hàng",
    icon: ShoppingCart,
    allowed: ["Sales"],
  },
  {
    href: "/admin/leads",
    label: "Yêu cầu báo giá",
    icon: MessageSquareQuote,
    allowed: ["Sales"],
  },
  {
    href: "/admin/chats",
    label: "Trợ lý AI",
    icon: Bot,
    allowed: ["Sales"],
  },
  { href: "/admin/products", label: "Sản phẩm", icon: Package, allowed: [] },
  {
    href: "/admin/stock",
    label: "Kho hàng",
    icon: Warehouse,
    allowed: ["Warehouse"],
  },
  {
    href: "/admin/categories",
    label: "Danh mục",
    icon: FolderTree,
    allowed: [],
  },
  { href: "/admin/brands", label: "Thương hiệu", icon: Tag, allowed: [] },
  { href: "/admin/discounts", label: "Khuyến mãi", icon: Percent, allowed: [] },
  { href: "/admin/reports", label: "Báo cáo", icon: BarChart3, allowed: [] },
  { href: "/admin/staff", label: "Nhân viên", icon: Users, allowed: [] },
  {
    href: "/admin/store",
    label: "Thông tin cửa hàng",
    icon: Store,
    allowed: [],
  },
  {
    href: "/admin/account",
    label: "Tài khoản của tôi",
    icon: KeyRound,
    allowed: "anyStaff",
  },
];

export function canOpen(item: MenuItem, roles: Role[]): boolean {
  return item.allowed === "anyStaff"
    ? roles.length > 0
    : hasAnyRole(roles, item.allowed);
}

export function getMenuItems(roles: Role[]): MenuItem[] {
  return MENU_ITEMS.filter((item) => canOpen(item, roles));
}
