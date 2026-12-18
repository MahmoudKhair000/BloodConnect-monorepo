import path from "node:path";
import type { NextConfig } from "next";

// The pnpm workspace root (two levels up from apps/client). Dependencies are
// hoisted/linked from here, so tracing and Turbopack must see it.
const monorepoRoot = path.join(__dirname, "../..");

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: monorepoRoot,
  // /backend-api/* is served by the route handler in
  // src/app/backend-api/[...path]/route.ts (it keeps the JWT in an httpOnly
  // cookie), so there is no rewrite here. It reads BLOODCONNECT_API_URL at
  // request time.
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
