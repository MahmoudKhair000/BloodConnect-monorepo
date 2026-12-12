import path from "node:path";
import type { NextConfig } from "next";

// The pnpm workspace root (two levels up from apps/client). Dependencies are
// hoisted/linked from here, so tracing and Turbopack must see it.
const monorepoRoot = path.join(__dirname, "../..");

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: monorepoRoot,
  async rewrites() {
    return [
      {
        source: "/backend-api/:path*",
        destination: `${process.env.BLOODCONNECT_API_URL ?? "http://localhost:4000"}/:path*`,
      },
    ];
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: monorepoRoot,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
