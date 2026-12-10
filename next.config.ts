import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // RF-01: un guion en PDF puede llegar a 5 MB (más el resto del formulario). Por defecto es 1 MB.
    serverActions: { bodySizeLimit: "6mb" },
  },
  async redirects() {
    // El primer proyecto de ejemplo es la puerta de entrada a la demo
    return [
      { source: "/demo", destination: "/proyectos/ejemplo/marea-baja", permanent: false },
      { source: "/proyectos/ejemplo", destination: "/proyectos/ejemplo/marea-baja", permanent: false },
    ];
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
