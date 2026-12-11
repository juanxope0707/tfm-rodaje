import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";

export function supabaseConfigurado(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}

/**
 * Cliente de Supabase con la sesión del usuario (cookies). Todas las consultas pasan por la RLS:
 * nunca se usa la clave secreta para leer datos de un usuario.
 */
export async function supabaseServidor() {
  // El cliente mira la caducidad del token con Date.now(). Con Cache Components hay que avisar a Next
  // de que lo que sigue va con cada petición; si no, lo toma por un valor de la parte estática.
  await io();
  const almacen = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => almacen.getAll(),
        setAll(lista) {
          // Desde un Server Component no se pueden escribir cookies; lo hace proxy.ts al refrescar.
          try {
            for (const { name, value, options } of lista) almacen.set(name, value, options);
          } catch {}
        },
      },
    },
  );
}

export interface Usuario {
  id: string;
  email: string;
}

/**
 * Usuario de la sesión, verificado (getClaims comprueba la firma del token). null si no hay
 * sesión o si el proyecto no tiene Supabase configurado (modo demo, ADR-009).
 */
export async function usuarioActual(): Promise<Usuario | null> {
  if (!supabaseConfigurado()) return null;
  const supabase = await supabaseServidor();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : "" };
}
