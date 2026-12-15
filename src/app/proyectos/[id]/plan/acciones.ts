"use server";

import { refresh } from "next/cache";
import { savePlan, type PlanInput, type SavePlanResult } from "@/application/plan";
import { RepositorioPlanSupabase } from "@/infrastructure/supabase/repositorio-plan";
import { RepositorioProyectosSupabase } from "@/infrastructure/supabase/repositorio-proyectos";
import { usuarioActual } from "@/infrastructure/supabase/servidor";

/**
 * Guarda el plan de un proyecto guardado (RF-08, RF-09). Se puede llamar con un POST directo, así que
 * comprueba la sesión; el caso de uso valida el plan y la RLS solo deja tocar proyectos propios.
 */
export async function guardarPlan(projectId: string, plan: PlanInput): Promise<SavePlanResult> {
  if (!(await usuarioActual())) {
    return { ok: false, error: "Tu sesión ha caducado. Vuelve a entrar para guardar los cambios." };
  }
  try {
    const r = await savePlan(
      { plans: new RepositorioPlanSupabase(), projects: new RepositorioProyectosSupabase() },
      projectId,
      plan,
    );
    if (r.ok) refresh();
    return r;
  } catch {
    return { ok: false, error: "No se ha podido guardar el plan. Inténtalo de nuevo en un momento." };
  }
}
