import { NextResponse, type NextRequest } from "next/server";

import { hasLocale, pickLocale } from "@/lib/i18n/locales";

/** Adds the language to customer URLs that do not have one. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (hasLocale(pathname.split("/")[1])) return;

  const url = request.nextUrl.clone();
  const locale = pickLocale(request.headers.get("accept-language"));
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Skips the API, the admin area, Next.js internals and files.
  matcher: ["/((?!api(?:/|$)|admin(?:/|$)|_next/|.*\\.).*)"],
};
