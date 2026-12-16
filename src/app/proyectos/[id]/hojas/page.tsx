import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { charactersOf } from "@/application/hojas";
import { linkState } from "@/domain/call-sheet";
import { PanelHojas } from "@/components/proyecto/panel-hojas";
import { NOMBRE_CATEGORIA } from "@/components/proyecto/proyecto-guardado";
import { RepositorioEnlacesSupabase } from "@/infrastructure/supabase/repositorio-enlaces";
import { RepositorioEquipoSupabase } from "@/infrastructure/supabase/repositorio-equipo";
import { claveSecretaConfigurada } from "@/infrastructure/supabase/servidor";
import { Cargando } from "../cargando";
import { proyectoDe, rutaProyecto } from "../espacio";
import { anadirPersona, asignarNecesidad, crearEnlace, quitarPersona, revocarEnlace } from "./acciones";

export const metadata = { title: "Hojas de rodaje" };

export default function Hojas({ params }: PageProps<"/proyectos/[id]/hojas">) {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido params={params} />
    </Suspense>
  );
}

/**
 * Equipo, reparto de necesidades y un enlace por persona a su hoja de rodaje (RF-11, ADR-022). Las hojas
 * siguen al plan guardado: sin fechas no hay cuándo caducar el enlace, y la pantalla lo explica.
 */
async function Contenido({ params }: { params: PageProps<"/proyectos/[id]/hojas">["params"] }) {
  const { guardado, necesidades, plan } = await proyectoDe(params);
  const [equipo, enlaces] = await Promise.all([
    new RepositorioEquipoSupabase().list(guardado.id),
    new RepositorioEnlacesSupabase().list(guardado.id),
  ]);
  const ahora = new Date();
  const orden = new Map(guardado.scenes.map((s) => [s.id, s.order]));
  const conFechas = plan.saved && plan.days.some((d) => d.date);
  const id = guardado.id;

  return (
    <div className="aparecer flex flex-col gap-4">
      <p className="max-w-[70ch] text-[14px] text-muted-foreground">
        Cada persona recibe un enlace privado con su hora de citación, el sitio con mapa, sus escenas y lo que le toca
        traer. Se abre en el móvil sin cuenta, se puede revocar y caduca una semana después del rodaje.{" "}
        <Link href={`${rutaProyecto(id)}/plan`} className="inline-flex items-center gap-1 font-semibold text-[var(--marca)]">
          Ver el plan <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      </p>
      <PanelHojas
        equipo={equipo}
        personajes={charactersOf(guardado)}
        enlaces={enlaces.map((l) => ({ id: l.id, crewMemberId: l.crewMemberId, expiresAt: l.expiresAt, state: linkState(l, ahora) }))}
        necesidades={necesidades
          .filter((n) => n.accepted)
          .map((n) => ({
            id: n.id,
            escena: orden.get(n.sceneId) ?? 0,
            departamento: NOMBRE_CATEGORIA[n.category],
            texto: n.description,
            ...(n.responsibleId ? { responsable: n.responsibleId } : {}),
          }))
          .sort((a, b) => a.escena - b.escena)}
        conFechas={conFechas}
        hojaPublicaDisponible={claveSecretaConfigurada()}
        // Cada acción lleva el proyecto ya puesto y vuelve a comprobar la sesión (ver acciones.ts)
        acciones={{
          anadir: anadirPersona.bind(null, id),
          quitar: quitarPersona.bind(null, id),
          asignar: asignarNecesidad.bind(null, id),
          crearEnlace: crearEnlace.bind(null, id),
          revocar: revocarEnlace.bind(null, id),
        }}
      />
    </div>
  );
}
