"use server";

import { refresh } from "next/cache";
import {
  addCrewMember,
  assignNeed,
  createCallLink,
  removeCrewMember,
  revokeCallLink,
  type CrewInput,
  type Result,
} from "@/application/hojas";
import { RepositorioEnlacesSupabase } from "@/infrastructure/supabase/repositorio-enlaces";
import { RepositorioEquipoSupabase } from "@/infrastructure/supabase/repositorio-equipo";
import { RepositorioNecesidadesSupabase } from "@/infrastructure/supabase/repositorio-necesidades";
import { RepositorioPlanSupabase } from "@/infrastructure/supabase/repositorio-plan";
import { RepositorioProyectosSupabase } from "@/infrastructure/supabase/repositorio-proyectos";
import { usuarioActual } from "@/infrastructure/supabase/servidor";
import { tokensNode } from "@/infrastructure/tokens";

/**
 * Equipo, reparto de necesidades y enlaces de hoja de rodaje (RF-11, ADR-022). Se pueden llamar con un POST
 * directo, así que cada una comprueba la sesión; los casos de uso validan y la RLS solo deja tocar
 * proyectos propios.
 */

const SIN_SESION = "Tu sesión ha caducado. Vuelve a entrar para guardar los cambios.";
const FALLO = "No se ha podido guardar. Inténtalo de nuevo en un momento.";

async function conSesion<T>(accion: () => Promise<Result<T>>): Promise<Result<T>> {
  if (!(await usuarioActual())) return { ok: false, error: SIN_SESION };
  try {
    const r = await accion();
    if (r.ok) refresh();
    return r;
  } catch {
    return { ok: false, error: FALLO };
  }
}

const aResultado = (hecho: boolean, error: string): Result => (hecho ? { ok: true } : { ok: false, error });

export async function anadirPersona(projectId: string, persona: CrewInput) {
  return conSesion(() =>
    addCrewMember({ crew: new RepositorioEquipoSupabase(), projects: new RepositorioProyectosSupabase() }, projectId, persona),
  );
}

export async function quitarPersona(projectId: string, memberId: string) {
  return conSesion(async () =>
    aResultado(await removeCrewMember(new RepositorioEquipoSupabase(), projectId, memberId), "No se encuentra esa persona."),
  );
}

export async function asignarNecesidad(projectId: string, needId: string, memberId: string) {
  return conSesion(async () =>
    aResultado(
      await assignNeed({ needs: new RepositorioNecesidadesSupabase(), crew: new RepositorioEquipoSupabase() }, projectId, needId, memberId),
      "No se ha podido asignar esa necesidad.",
    ),
  );
}

/** Devuelve el token una sola vez: el navegador arma el enlace y la base de datos solo guarda su hash. */
export async function crearEnlace(projectId: string, memberId: string) {
  return conSesion(() =>
    createCallLink(
      {
        crew: new RepositorioEquipoSupabase(),
        links: new RepositorioEnlacesSupabase(),
        plans: new RepositorioPlanSupabase(),
        tokens: tokensNode,
      },
      projectId,
      memberId,
      new Date(),
    ),
  );
}

export async function revocarEnlace(projectId: string, linkId: string) {
  return conSesion(async () =>
    aResultado(
      await revokeCallLink(new RepositorioEnlacesSupabase(), projectId, linkId, new Date()),
      "Ese enlace ya no estaba activo.",
    ),
  );
}
