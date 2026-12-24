import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE } from "@/lib/auth/session-cookie";
import { isAdminPath, SIGN_IN_PATH } from "@/lib/auth/sign-in-url";
import { hasLocale, pickLocale } from "@/lib/i18n/locales";
import { NOT_FOUND_PATH, readSlugPage, slugPageExists } from "@/lib/slug-pages";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isAdminPath(pathname)) return redirectToSignIn(request);
  if (hasLocale(pathname.split("/")[1])) return rewriteMissingPage(request);

  // Customer URLs without a language get one.
  const url = request.nextUrl.clone();
  const locale = pickLocale(request.headers.get("accept-language"));
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

/**
 * With cacheComponents the page shell leaves with 200 before a page can call notFound(), and Next.js
 * then only adds noindex. So a product, category or article that does not exist is found here, before
 * the page, and gets the not-found page with a real 404.
 */
async function rewriteMissingPage(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") return;
  const page = readSlugPage(request.nextUrl.pathname);
  if (!page || (await slugPageExists(page)) !== false) return;

  const url = request.nextUrl.clone();
  url.pathname = `/${page.locale}${NOT_FOUND_PATH}`;
  url.search = "";
  return NextResponse.rewrite(url);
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
