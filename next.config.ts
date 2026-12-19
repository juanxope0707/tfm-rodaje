import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // RF-01: un guion en PDF puede llegar a 5 MB (más el resto del formulario). Por defecto es 1 MB.
    serverActions: { bodySizeLimit: "6mb" },
  },
  async headers() {
    // ADR-025: cabeceras de seguridad en todas las rutas. La CSP no limita los scripts (eso pediría
    // nonces y quitaría el prerenderizado); sí impide meter la app en un marco ajeno, los plugins,
    // cambiar la base de las URL y enviar formularios a otra web. La hoja pública pone además
    // `no-referrer` con su propia metaetiqueta.
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
          },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        ],
      },
    ];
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
