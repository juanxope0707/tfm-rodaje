import { Suspense } from "react";
import { GuionMarcado } from "@/components/proyecto/guion-marcado";
import { Cargando } from "../cargando";
import { proyectoDe } from "../espacio";

export const metadata = { title: "Guion" };

export default function Guion({ params }: PageProps<"/proyectos/[id]/guion">) {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido params={params} />
    </Suspense>
  );
}

async function Contenido({ params }: { params: PageProps<"/proyectos/[id]/guion">["params"] }) {
  const { guardado, consultas } = await proyectoDe(params);
  return (
    <GuionMarcado
      titulo={guardado.title}
      autor={guardado.author}
      escenas={guardado.scenes}
      necesidades={consultas.proyecto.necesidades}
    />
  );
}
