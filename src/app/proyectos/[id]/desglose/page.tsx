import { Suspense } from "react";
import { TableroDesglose } from "@/components/proyecto/tablero-desglose";
import { Cargando } from "../cargando";
import { proyectoDe } from "../espacio";

export const metadata = { title: "Desglose" };

export default function Pagina({ params }: PageProps<"/proyectos/[id]/desglose">) {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido params={params} />
    </Suspense>
  );
}

async function Contenido({ params }: { params: PageProps<"/proyectos/[id]/desglose">["params"] }) {
  const { consultas } = await proyectoDe(params);
  return <TableroDesglose proyecto={consultas.proyecto} />;
}
