import { Suspense } from "react";
import { minRestOf, warningScenesOf } from "@/application/plan";
import { TableroPlan } from "@/components/proyecto/tablero-plan";
import { RepositorioLugaresSupabase } from "@/infrastructure/supabase/repositorio-lugares";
import { Cargando } from "../cargando";
import { proyectoDe } from "../espacio";
import { guardarPlan } from "./acciones";

export const metadata = { title: "Plan de rodaje" };

export default function Pagina({ params }: PageProps<"/proyectos/[id]/plan">) {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido params={params} />
    </Suspense>
  );
}

async function Contenido({ params }: { params: PageProps<"/proyectos/[id]/plan">["params"] }) {
  const { guardado, plan, consultas } = await proyectoDe(params);
  const lugares = await new RepositorioLugaresSupabase().list(guardado.id);
  return (
    <TableroPlan
      proyecto={consultas.proyecto}
      guardable={{
        inicial: plan.days,
        propuesta: plan.proposal,
        guardado: plan.saved,
        escenas: warningScenesOf(guardado),
        // Solo cuentan los sitios con decorados: los vacíos no salen en el plan
        sinDireccion: lugares.filter((l) => !l.address && l.sets.length > 0).map((l) => l.name),
        descansoMinimo: minRestOf(guardado),
        // La acción lleva el proyecto ya puesto y vuelve a comprobar la sesión (ver acciones.ts)
        guardar: guardarPlan.bind(null, guardado.id),
      }}
    />
  );
}
