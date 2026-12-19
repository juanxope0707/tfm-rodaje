const BASE = "http://destino.invalid";

/**
 * Adónde volver tras entrar (?siguiente=). Solo rutas propias: se resuelve como haría el navegador
 * (que trata `\` como `/` y quita tabuladores y saltos de línea) y si el origen cambia se vuelve al
 * inicio. Así `/\otra.example` o `//otra.example` no llevan a otra web (redirección abierta).
 */
export function destinoSeguro(siguiente?: string): string {
  if (!siguiente || !siguiente.startsWith("/")) return "/";
  try {
    const url = new URL(siguiente, BASE);
    return url.origin === BASE ? `${url.pathname}${url.search}${url.hash}` : "/";
  } catch {
    return "/";
  }
}
