type Header = { key: string; value: string };

/**
 * Headers sent with every page and API answer. No script policy yet: Next.js inline scripts would need nonces,
 * which make every page dynamic. These directives limit framing, plugins, forms and file sniffing instead.
 */
export function getSecurityHeaders(
  isProduction: boolean,
  isDemo = false,
): Header[] {
  const headers: Header[] = [
    {
      key: "Content-Security-Policy",
      value:
        "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
    },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=()",
    },
  ];

  // Browsers ignore it over plain HTTP, so it only matters behind the HTTPS web server.
  if (isProduction) {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=63072000",
    });
  }

  // A demo sells nothing, so it must not turn up in search results as a shop.
  if (isDemo) {
    headers.push({ key: "X-Robots-Tag", value: "noindex, nofollow" });
  }

  return headers;
}
