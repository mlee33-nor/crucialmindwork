import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  /*
   * PGlite ships a WASM build with its own filesystem shims. Bundling it into
   * the server build rewrites those shims and they start handing Node fs a
   * URL where it wants a string — which surfaces as an opaque "Failed query"
   * on the very first statement. Loading it as a real external module keeps
   * its own resolution intact.
   */
  serverExternalPackages: ["@electric-sql/pglite"],
  /*
   * PGlite loads its Postgres build from .wasm and .data files next to its
   * own module. Next's production tracer only follows JS imports, so those
   * assets are absent from the standalone output and the server starts fine
   * then fails on the first query with "PGlite failed to initialize
   * properly". Naming them explicitly is the only way to get them copied.
   */
  outputFileTracingIncludes: {
    "/**": [
      "./node_modules/@electric-sql/pglite/dist/*.wasm",
      "./node_modules/@electric-sql/pglite/dist/*.data",
    ],
  },
  // Audio blobs and transcripts move through route handlers; keep the body cap
  // generous enough for a full session transcript payload at debrief time.
  experimental: {
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
