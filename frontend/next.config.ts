import type { NextConfig } from "next";

import { API_URL } from "./lib/api-url";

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
