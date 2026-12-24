import type { Metadata } from "next";

import "@/app/globals.css";
import { inter } from "@/lib/admin-font";

export const metadata: Metadata = {
  title: { default: "Quản trị EShop", template: "%s | Quản trị EShop" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    // Browser extensions change <html> before React loads; this ignores only that tag.
    <html
      lang="vi"
      className={`${inter.variable} dark admin-theme`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
