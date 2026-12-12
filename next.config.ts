import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Docker image runs Next's own server, which needs a self-contained
  // build. Vercel makes its own output, so this is only on for Docker.
  output: process.env.SELF_HOSTED === "1" ? "standalone" : undefined,
  cacheComponents: true,
  partialPrefetching: true,
  agentRules: false,
  experimental: {
    agentUpgrade: false,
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
