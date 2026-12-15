import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const pageExtensions = ["tsx", "ts", "jsx", "js"];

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
};

/**
 * Back-office (/admin) : ses routes sont en `.dev.tsx`, reconnues seulement par `next dev`.
 * Elles n'existent donc pas dans le site construit (docs/11-back-office.md).
 */
export default function config(phase: string): NextConfig {
  return phase === PHASE_DEVELOPMENT_SERVER
    ? { ...nextConfig, pageExtensions: [...pageExtensions, "dev.tsx"] }
    : { ...nextConfig, pageExtensions };
}
