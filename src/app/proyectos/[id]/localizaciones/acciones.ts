"use server";

import { refresh } from "next/cache";
import { moveSet, updatePlace } from "@/application/localizaciones";
import type { EstadoLugar } from "@/components/proyecto/editor-lugar";
import { GeocodificadorNominatim } from "@/infrastructure/mapas/openstreetmap";
import { RepositorioLugaresSupabase } from "@/infrastructure/supabase/repositorio-lugares";
import { usuarioActual } from "@/infrastructure/supabase/servidor";

/**
 * Acciones de las localizaciones de un proyecto guardado (RF-05, RF-09). Se pueden llamar con un POST
 * directo, así que cada una comprueba la sesión; la RLS hace el resto (solo toca sitios de sus proyectos).
 */

const MENSAJE_SIN_SESION = "Tu sesión ha caducado. Vuelve a entrar para guardar los cambios.";

export async function guardarLugar(projectId: string, anterior: EstadoLugar, formData: FormData): Promise<EstadoLugar> {
  if (!(await usuarioActual())) return { error: MENSAJE_SIN_SESION };
  try {
    const r = await updatePlace(
      { repo: new RepositorioLugaresSupabase(), geocoder: new GeocodificadorNominatim() },
      projectId,
      {
        placeId: String(formData.get("lugar") ?? ""),
        name: String(formData.get("nombre") ?? ""),
        address: String(formData.get("direccion") ?? ""),
        isPublicRoad: formData.get("via-publica") === "on",
      },
    );
    if (!r.ok) return { error: r.error };
    refresh();
    return { aviso: r.aviso, ok: (anterior.ok ?? 0) + 1 };
  } catch {
    return { error: "No se ha podido guardar. Inténtalo de nuevo en un momento." };
  }
}

export async function moverDecorado(projectId: string, setId: string, destino: string): Promise<boolean> {
  if (!(await usuarioActual())) return false;
  const hecho = await moveSet(new RepositorioLugaresSupabase(), projectId, { setId, target: destino }).catch(() => false);
  refresh();
  return hecho;
}
