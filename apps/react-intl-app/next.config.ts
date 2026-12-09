import type { NextConfig } from "next";

// No i18n plugin: react-intl needs none. Messages are plain JSON with explicit
// ids, formatted at runtime, so an edited value is used as it is saved.
const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    agentUpgrade: "security",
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
