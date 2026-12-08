/**
 * Logotipo de la app: una claqueta en blanco y negro, con el brazo de franjas abierto y, en la
 * pizarra, una página de guion. El punto rojo es el piloto de grabar. El mismo dibujo está en
 * app/icon.svg. ADR-013.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden className={className}>
      <defs>
        <clipPath id="logo-brazo">
          <rect x="8" y="10" width="48" height="11" />
        </clipPath>
      </defs>
      <rect width="64" height="64" fill="#0b0b0b" />
      <g transform="rotate(-12 8 21)">
        <rect x="8" y="10" width="48" height="11" fill="#ececea" />
        <g clipPath="url(#logo-brazo)" fill="#0b0b0b">
          <path d="M14 10h7l-7 11h-7zM28 10h7l-7 11h-7zM42 10h7l-7 11h-7zM56 10h7l-7 11h-7z" />
        </g>
      </g>
      <rect x="8" y="24" width="48" height="30" fill="#ececea" />
      <g stroke="#0b0b0b" strokeWidth="2.6">
        <path d="M14 32H44" />
        <path d="M24 39H34" />
        <path d="M18 46H40" />
      </g>
      <rect x="47" y="43" width="5" height="5" fill="#ff4d2e" />
    </svg>
  );
}
