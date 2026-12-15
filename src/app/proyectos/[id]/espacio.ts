import { notFound } from "next/navigation";
import { cache } from "react";
import type { StoredNeed } from "@/application/necesidades";
import { planOf } from "@/application/plan";
import type { StoredProject } from "@/application/proyectos";
import { consultasDe, type Consultas } from "@/components/proyecto/datos-ejemplo";
import { espacioDeProyecto } from "@/components/proyecto/proyecto-guardado";
import { RepositorioNecesidadesSupabase } from "@/infrastructure/supabase/repositorio-necesidades";
import { RepositorioPlanSupabase } from "@/infrastructure/supabase/repositorio-plan";
import { RepositorioProyectosSupabase } from "@/infrastructure/supabase/repositorio-proyectos";

/** Secciones que ya tienen datos guardados en un proyecto real (el resto llega con sus bloques). */
export const SECCIONES_GUARDADO = ["", "/guion", "/desglose", "/plan", "/localizaciones", "/hojas"] as const;

export const rutaProyecto = (id: string) => `/proyectos/${id}`;

/**
 * Lee el proyecto, sus necesidades y su plan una vez por petición aunque los pidan el layout y la página
 * (`cache` de React), las tres lecturas a la vez. La RLS decide: si no es del usuario o no existe, 404.
 */
const leer = cache(async (id: string) => {
  const [guardado, necesidades, jornadas] = await Promise.all([
    new RepositorioProyectosSupabase().get(id),
    new RepositorioNecesidadesSupabase().list(id),
    new RepositorioPlanSupabase().get(id),
  ]);
  return guardado ? { guardado, necesidades, plan: planOf(guardado, jornadas) } : null;
});

export async function proyectoDe(
  params: Promise<{ id: string }>,
): Promise<{ guardado: StoredProject; necesidades: StoredNeed[]; plan: ReturnType<typeof planOf>; consultas: Consultas }> {
  const { id } = await params;
  const leido = await leer(id);
  if (!leido) notFound();
  return {
    guardado: leido.guardado,
    necesidades: leido.necesidades,
    plan: leido.plan,
    consultas: consultasDe(
      espacioDeProyecto(leido.guardado, leido.necesidades, leido.plan.saved ? leido.plan.days : undefined),
    ),
  };
}
