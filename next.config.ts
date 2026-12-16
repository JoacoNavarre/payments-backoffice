import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Partial Prerendering: static shell first, session-dependent parts stream in.
  cacheComponents: true,
  partialPrefetching: true,
  // PGlite ships WASM + data files that must not be bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  // The embedded database runs the SQL migrations at runtime.
  outputFileTracingIncludes: { "/**": ["./drizzle/**/*"] },
};

export default nextConfig;
