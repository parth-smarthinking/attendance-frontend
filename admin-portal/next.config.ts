import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Send the root URL to the sign-in chooser (Admin / HR or Employee).
  // Browser calls go to /api/v1 on this server and are forwarded to the backend, so there is
  // no CORS setup. Change the backend address with API_URL in .env.local.
  async rewrites() {
    const backend = process.env.API_URL ?? "http://localhost:3000";
    return [{ source: "/api/v1/:path*", destination: `${backend}/api/v1/:path*` }];
  },
  async redirects() {
    return [{ source: "/", destination: "/login", permanent: false }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
