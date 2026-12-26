import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents queda apagado: OpenNext (Cloudflare) todavía no lo soporta completo.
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

import('@opennextjs/cloudflare').then(m => m.initOpenNextCloudflareForDev());
