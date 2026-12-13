import { Suspense } from "react";
import { TableroDesglose } from "@/components/proyecto/tablero-desglose";
import { pendingSuggestions, suggestNeeds } from "@/domain/suggested-needs";
import { Cargando } from "../cargando";
import { proyectoDe } from "../espacio";
import { anadirNecesidad, borrarNecesidad, decidirSugerencia, extraerConIA, marcarNecesidad } from "./acciones";

export const metadata = { title: "Desglose" };

export default function Pagina({ params }: PageProps<"/proyectos/[id]/desglose">) {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido params={params} />
    </Suspense>
  );
}

async function Contenido({ params }: { params: PageProps<"/proyectos/[id]/desglose">["params"] }) {
  const { guardado, necesidades, consultas } = await proyectoDe(params);
  const id = guardado.id;
  // RF-04: las reglas se recalculan con el guion; salen las que aún no se han aceptado ni descartado
  const sugerencias = pendingSuggestions(suggestNeeds(guardado.scenes), necesidades);
  // Las acciones llevan el proyecto ya puesto; cada una vuelve a comprobar la sesión (ver acciones.ts)
  return (
    <TableroDesglose
      proyecto={consultas.proyecto}
      sugerencias={sugerencias}
      acciones={{
        anadir: anadirNecesidad.bind(null, id),
        marcar: marcarNecesidad.bind(null, id),
        borrar: borrarNecesidad.bind(null, id),
        decidir: decidirSugerencia.bind(null, id),
        extraerIA: extraerConIA.bind(null, id),
      }}
    />
  );
}
