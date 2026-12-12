"use server";

import { refresh } from "next/cache";
import { addManualNeed, decideSuggestion, removeNeed, setNeedStatus } from "@/application/necesidades";
import { RepositorioNecesidadesSupabase } from "@/infrastructure/supabase/repositorio-necesidades";
import { RepositorioProyectosSupabase } from "@/infrastructure/supabase/repositorio-proyectos";
import { usuarioActual } from "@/infrastructure/supabase/servidor";

/**
 * Acciones del desglose de un proyecto guardado (RF-02, RF-06). Se pueden llamar con un POST directo,
 * así que cada una comprueba la sesión; la RLS hace el resto (solo toca necesidades de sus proyectos).
 */

export type EstadoAnadir = { error?: string; ok?: number };

const MENSAJE_SIN_SESION = "Tu sesión ha caducado. Vuelve a entrar para guardar los cambios.";

export async function anadirNecesidad(projectId: string, anterior: EstadoAnadir, formData: FormData): Promise<EstadoAnadir> {
  if (!(await usuarioActual())) return { error: MENSAJE_SIN_SESION };
  // Las escenas válidas son las del proyecto tal como lo ve el usuario: si no es suyo, no hay ninguna
  const proyecto = await new RepositorioProyectosSupabase().get(projectId);
  if (!proyecto) return { error: "No se encuentra el proyecto." };

  try {
    const r = await addManualNeed(
      new RepositorioNecesidadesSupabase(),
      proyecto.id,
      proyecto.scenes.map((s) => s.id),
      {
        sceneId: String(formData.get("escena") ?? ""),
        category: String(formData.get("categoria") ?? ""),
        description: String(formData.get("descripcion") ?? ""),
      },
    );
    if (!r.ok) return { error: r.error };
  } catch {
    return { error: "No se ha podido guardar. Inténtalo de nuevo en un momento." };
  }
  refresh();
  // Contador para que el formulario sepa que ha ido bien y se vacíe
  return { ok: (anterior.ok ?? 0) + 1 };
}

export async function marcarNecesidad(projectId: string, needId: string, conseguida: boolean): Promise<boolean> {
  if (!(await usuarioActual())) return false;
  const hecho = await setNeedStatus(new RepositorioNecesidadesSupabase(), projectId, needId, conseguida).catch(() => false);
  refresh();
  return hecho;
}

export async function borrarNecesidad(projectId: string, needId: string): Promise<boolean> {
  if (!(await usuarioActual())) return false;
  const hecho = await removeNeed(new RepositorioNecesidadesSupabase(), projectId, needId).catch(() => false);
  refresh();
  return hecho;
}

/** RF-04: aceptar o descartar una sugerencia. El caso de uso la recalcula con el guion guardado. */
export async function decidirSugerencia(projectId: string, sceneId: string, rule: string, aceptar: boolean): Promise<boolean> {
  if (!(await usuarioActual())) return false;
  const proyecto = await new RepositorioProyectosSupabase().get(projectId);
  if (!proyecto) return false;
  const hecho = await decideSuggestion(
    new RepositorioNecesidadesSupabase(),
    proyecto.id,
    proyecto.scenes,
    { sceneId, rule },
    aceptar,
  ).catch(() => false);
  refresh();
  return hecho;
}
