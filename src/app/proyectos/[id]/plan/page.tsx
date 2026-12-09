import { Suspense } from "react";
import { TableroPlan } from "@/components/proyecto/tablero-plan";
import { Cargando } from "../cargando";
import { proyectoDe } from "../espacio";

export const metadata = { title: "Plan de rodaje" };

export default function Pagina({ params }: PageProps<"/proyectos/[id]/plan">) {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido params={params} />
    </Suspense>
  );
}

async function Contenido({ params }: { params: PageProps<"/proyectos/[id]/plan">["params"] }) {
  const { consultas } = await proyectoDe(params);
  return (
    <div className="flex flex-col gap-4">
      <p className="superficie px-4 py-3 text-[13.5px] text-muted-foreground">
        Las jornadas aún no tienen fecha y los cambios que hagas en las tiras todavía no se guardan: al volver, el plan
        sale otra vez de la propuesta.
      </p>
      <TableroPlan proyecto={consultas.proyecto} />
    </div>
  );
}
