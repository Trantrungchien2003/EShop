export const ADMIN_PATH = "/admin";
export const SIGN_IN_PATH = "/admin/sign-in";

export function isAdminPath(pathname: string): boolean {
  return pathname === ADMIN_PATH || pathname.startsWith(`${ADMIN_PATH}/`);
}

/**
 * The admin page to open after signing in. The value comes from the address bar, so anything outside the admin
 * area is ignored: a link must not be able to send staff to another site after they enter their password.
 */
export function getSafeReturnUrl(value: unknown): string {
  if (typeof value !== "string") return ADMIN_PATH;

  const base = "http://localhost";
  const url = URL.parse(value, base);
  if (url?.origin !== base) return ADMIN_PATH;
  if (!isAdminPath(url.pathname) || url.pathname === SIGN_IN_PATH) {
    return ADMIN_PATH;
  }
  return url.pathname + url.search;
}
