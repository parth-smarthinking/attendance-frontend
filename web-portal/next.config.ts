import { networkInterfaces } from "node:os";

import type { NextConfig } from "next";

// `next dev` only serves its scripts to localhost, so on a phone the sign-in page shows but does
// nothing. Allow this computer's own Wi-Fi/LAN addresses, read when the dev server starts:
// restart it after changing networks. Ignored by production builds.
const lanAddresses = Object.values(networkInterfaces())
  .flatMap((list) => list ?? [])
  .filter((a) => a.family === "IPv4" && !a.internal)
  .map((a) => a.address);

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: lanAddresses,
  cacheComponents: true,
  partialPrefetching: true,
  // Send the root URL to the sign-in chooser (Admin / HR or Employee).
  // Browser calls go to /api/v1 on this server and are forwarded to the backend, so there is
  // no CORS setup. Change the backend address with API_URL in .env.local.
  async rewrites() {
    const backend = process.env.API_URL ?? "https://d3f1v4y4c3hddn.cloudfront.net";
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
