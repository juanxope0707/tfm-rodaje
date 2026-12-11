import { Suspense } from "react";
import { TableroDesglose } from "@/components/proyecto/tablero-desglose";
import { Cargando } from "../cargando";
import { proyectoDe } from "../espacio";
import { anadirNecesidad, borrarNecesidad, marcarNecesidad } from "./acciones";

export const metadata = { title: "Desglose" };

export default function Pagina({ params }: PageProps<"/proyectos/[id]/desglose">) {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido params={params} />
    </Suspense>
  );
}

async function Contenido({ params }: { params: PageProps<"/proyectos/[id]/desglose">["params"] }) {
  const { guardado, consultas } = await proyectoDe(params);
  const id = guardado.id;
  // Las acciones llevan el proyecto ya puesto; cada una vuelve a comprobar la sesión (ver acciones.ts)
  return (
    <TableroDesglose
      proyecto={consultas.proyecto}
      acciones={{
        anadir: anadirNecesidad.bind(null, id),
        marcar: marcarNecesidad.bind(null, id),
        borrar: borrarNecesidad.bind(null, id),
      }}
    />
  );
}
