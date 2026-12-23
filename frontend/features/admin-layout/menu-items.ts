import {
  BarChart3,
  Bot,
  ClipboardList,
  FolderTree,
  Images,
  Newspaper,
  KeyRound,
  LayoutDashboard,
  Contact,
  MessageSquareQuote,
  Package,
  Percent,
  ScanBarcode,
  ShoppingCart,
  Star,
  MessageCircleQuestion,
  Store,
  Tag,
  Ticket,
  Handshake,
  UserCog,
  Users,
  Warehouse,
  Wrench,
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
    href: "/admin/reviews",
    label: "Đánh giá",
    icon: Star,
    allowed: ["Sales"],
  },
  {
    href: "/admin/questions",
    label: "Hỏi đáp",
    icon: MessageCircleQuestion,
    allowed: ["Sales"],
  },
  {
    href: "/admin/leads",
    label: "Yêu cầu báo giá",
    icon: MessageSquareQuote,
    allowed: ["Sales"],
  },
  {
    href: "/admin/customers",
    label: "Khách hàng",
    icon: Contact,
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
    href: "/admin/stock/orders",
    label: "Đơn chờ serial",
    icon: ClipboardList,
    allowed: ["Sales", "Warehouse"],
  },
  {
    href: "/admin/serials",
    label: "Tra cứu serial",
    icon: ScanBarcode,
    allowed: ["Sales", "Warehouse"],
  },
  {
    href: "/admin/repairs",
    label: "Sửa chữa",
    icon: Wrench,
    allowed: ["Sales", "Warehouse"],
  },
  {
    href: "/admin/categories",
    label: "Danh mục",
    icon: FolderTree,
    allowed: [],
  },
  { href: "/admin/brands", label: "Thương hiệu", icon: Tag, allowed: [] },
  { href: "/admin/discounts", label: "Khuyến mãi", icon: Percent, allowed: [] },
  {
    href: "/admin/discount-codes",
    label: "Mã giảm giá",
    icon: Ticket,
    allowed: [],
  },
  { href: "/admin/banners", label: "Banner", icon: Images, allowed: [] },
  { href: "/admin/articles", label: "Bài viết", icon: Newspaper, allowed: [] },
  { href: "/admin/resellers", label: "Đại lý", icon: Handshake, allowed: [] },
  {
    href: "/admin/customer-accounts",
    label: "Tài khoản khách",
    icon: UserCog,
    allowed: [],
  },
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

function normalizePathname(pathname: string): string {
  return pathname.length > 1 && pathname.endsWith("/")
    ? pathname.slice(0, -1)
    : pathname;
}

/**
 * Picks the single most specific matching menu href for the current pathname so
 * nested items such as /admin/stock/orders do not also highlight /admin/stock.
 */
export function getActiveMenuHref(
  pathname: string,
  items: readonly MenuItem[] = MENU_ITEMS,
): string | null {
  const normalized = normalizePathname(pathname);
  let activeHref: string | null = null;

  for (const item of items) {
    const matches =
      item.href === "/admin"
        ? normalized === "/admin"
        : normalized === item.href || normalized.startsWith(`${item.href}/`);
    if (matches && (!activeHref || item.href.length > activeHref.length)) {
      activeHref = item.href;
    }
  }

  return activeHref;
}
