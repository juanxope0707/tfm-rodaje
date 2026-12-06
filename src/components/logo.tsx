/**
 * Logotipo de la app: la claqueta abierta y, en su cuerpo, una página de guion (encabezado,
 * personaje y diálogo). Degradado del logo de Juan Paraíso. El mismo dibujo está en app/icon.svg.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden className={className}>
      <defs>
        <linearGradient id="logo-fondo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#00BEFF" />
          <stop offset="1" stopColor="#0080FF" />
        </linearGradient>
        <linearGradient id="logo-brillo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".3" />
          <stop offset=".55" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="logo-rayas">
          <rect width="64" height="64" fill="#fff" />
          <path d="M21 15h5l-4 7.5h-5zM31 15h5l-4 7.5h-5zM41 15h5l-4 7.5h-5z" fill="#000" />
        </mask>
      </defs>
      <rect width="64" height="64" rx="15" fill="url(#logo-fondo)" />
      <rect width="64" height="64" rx="15" fill="url(#logo-brillo)" />
      <g transform="rotate(-14 15 23)">
        <rect x="15" y="15" width="34" height="7.5" rx="1.8" fill="#fff" mask="url(#logo-rayas)" />
      </g>
      <rect x="15" y="25.5" width="34" height="24" rx="3.5" fill="#fff" />
      <g stroke="#0A84FF" strokeWidth="2.6" strokeLinecap="round">
        <path d="M20.5 32H43.5" />
        <path d="M28.5 37.5H35.5" />
        <path d="M24.5 43H39.5" />
      </g>
    </svg>
  );
}
