import type { Metadata } from "next";

import "@/app/globals.css";
import { inter } from "@/lib/admin-font";
import { THEME_SCRIPT } from "@/lib/theme/theme-script";

export const metadata: Metadata = {
  title: { default: "Quản trị EShop", template: "%s | Quản trị EShop" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    // The theme script and browser extensions change <html> before React loads; this ignores only that tag.
    <html
      lang="vi"
      className={`${inter.variable} admin-theme`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
