import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refresca la sesión de Supabase en cada navegación y manda a /entrar a quien entre sin sesión
 * en /proyectos. Es solo una comprobación optimista: la protección de verdad es la RLS y la
 * comprobación de la sesión en cada acción del servidor (guía de autenticación de Next 16).
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !clave) return NextResponse.next({ request });

  let respuesta = NextResponse.next({ request });
  const supabase = createServerClient(url, clave, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(lista, cabeceras) {
        for (const { name, value } of lista) request.cookies.set(name, value);
        respuesta = NextResponse.next({ request });
        for (const { name, value, options } of lista) respuesta.cookies.set(name, value, options);
        for (const [nombre, valor] of Object.entries(cabeceras ?? {})) respuesta.headers.set(nombre, valor);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const ruta = request.nextUrl.pathname;
  // Los proyectos de ejemplo son públicos (ADR-009, ADR-012); el resto de /proyectos pide sesión
  const esEjemplo = ruta === "/proyectos/ejemplo" || ruta.startsWith("/proyectos/ejemplo/");
  if (!data?.claims && ruta.startsWith("/proyectos") && !esEjemplo) {
    const destino = new URL("/entrar", request.url);
    destino.searchParams.set("siguiente", request.nextUrl.pathname);
    return NextResponse.redirect(destino);
  }
  return respuesta;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|jpg|webp|ico)$).*)"],
};
