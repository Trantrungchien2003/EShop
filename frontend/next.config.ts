import type { NextConfig } from "next";

import { API_URL } from "./lib/api-url";
import { isDemoMode } from "./lib/demo-mode";
import { getSecurityHeaders } from "./lib/security-headers";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: getSecurityHeaders(
          process.env.NODE_ENV === "production",
          isDemoMode(),
        ),
      },
    ];
  },
  async rewrites() {
    return [
      {
        // Everything except driver uploads, which a route handler in app/api passes on.
        source: "/api/:path((?!admin/products/\\d+/downloads$).*)",
        destination: `${API_URL}/api/:path`,
      },
    ];
  },
};

export default nextConfig;
