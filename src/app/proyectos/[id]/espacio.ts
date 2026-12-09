import { notFound } from "next/navigation";
import { cache } from "react";
import { consultasDe, type Consultas } from "@/components/proyecto/datos-ejemplo";
import { espacioDeProyecto } from "@/components/proyecto/proyecto-guardado";
import { RepositorioProyectosSupabase } from "@/infrastructure/supabase/repositorio-proyectos";
import type { StoredProject } from "@/application/proyectos";

/** Secciones que ya tienen datos guardados en un proyecto real (el resto llega con sus bloques). */
export const SECCIONES_GUARDADO = ["", "/guion", "/desglose", "/plan", "/localizaciones", "/hojas"] as const;

export const rutaProyecto = (id: string) => `/proyectos/${id}`;

/**
 * Lee el proyecto una vez por petición aunque lo pidan el layout y la página (`cache` de React).
 * La RLS decide: si no es del usuario o no existe, 404.
 */
const leer = cache(async (id: string) => new RepositorioProyectosSupabase().get(id));

export async function proyectoDe(
  params: Promise<{ id: string }>,
): Promise<{ guardado: StoredProject; consultas: Consultas }> {
  const { id } = await params;
  const guardado = await leer(id);
  if (!guardado) notFound();
  return { guardado, consultas: consultasDe(espacioDeProyecto(guardado)) };
}
