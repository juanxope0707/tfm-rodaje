import { Suspense } from "react";
import { ListaLocalizaciones } from "@/components/proyecto/lista-localizaciones";
import { Cargando } from "../cargando";
import { proyectoDe } from "../espacio";

export const metadata = { title: "Localizaciones" };

export default function Localizaciones({ params }: PageProps<"/proyectos/[id]/localizaciones">) {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido params={params} />
    </Suspense>
  );
}

async function Contenido({ params }: { params: PageProps<"/proyectos/[id]/localizaciones">["params"] }) {
  const { consultas } = await proyectoDe(params);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-[13.5px] text-muted-foreground">
        Las localizaciones salen de los encabezados del guion, agrupadas por sitio. Todavía no tienen dirección real ni
        permiso: cuando se aterrice el plan, cada una tendrá su sitio y, si es en la vía pública, el aviso de permiso.
      </p>
      <ListaLocalizaciones consultas={consultas} />
    </div>
  );
}
