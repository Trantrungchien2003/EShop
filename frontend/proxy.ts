import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE } from "@/lib/auth/session-cookie";
import { isAdminPath, SIGN_IN_PATH } from "@/lib/auth/sign-in-url";
import { hasLocale, pickLocale } from "@/lib/i18n/locales";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isAdminPath(pathname)) return redirectToSignIn(request);
  if (hasLocale(pathname.split("/")[1])) return;

  // Customer URLs without a language get one.
  const url = request.nextUrl.clone();
  const locale = pickLocale(request.headers.get("accept-language"));
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

/**
 * A quick check that only sees whether there is a session cookie, not whether it is valid. requireStaff()
 * in each admin page does the real check.
 */
function redirectToSignIn(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === SIGN_IN_PATH) return;
  if (
    request.cookies.getAll().some(({ name }) => name.startsWith(SESSION_COOKIE))
  ) {
    return;
  }

  const url = request.nextUrl.clone();
  url.pathname = SIGN_IN_PATH;
  url.search = new URLSearchParams({
    returnUrl: pathname + search,
  }).toString();
  return NextResponse.redirect(url);
}

export const config = {
  // Skips the API, Next.js internals, extensionless icon routes and files.
  matcher: ["/((?!api(?:/|$)|_next/|icon(?:/|$)|apple-icon(?:/|$)|.*\\.).*)"],
};
