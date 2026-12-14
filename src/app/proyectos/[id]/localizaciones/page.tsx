import { Suspense } from "react";
import { ListaLocalizaciones, type LugarGuardado } from "@/components/proyecto/lista-localizaciones";
import { RepositorioLugaresSupabase } from "@/infrastructure/supabase/repositorio-lugares";
import { Cargando } from "../cargando";
import { proyectoDe } from "../espacio";
import { guardarLugar, moverDecorado } from "./acciones";

export const metadata = { title: "Localizaciones" };

export default function Localizaciones({ params }: PageProps<"/proyectos/[id]/localizaciones">) {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido params={params} />
    </Suspense>
  );
}

async function Contenido({ params }: { params: PageProps<"/proyectos/[id]/localizaciones">["params"] }) {
  const { guardado, consultas } = await proyectoDe(params);
  const lugares: LugarGuardado[] = (await new RepositorioLugaresSupabase().list(guardado.id)).map((l) => ({
    id: l.id,
    nombre: l.name,
    ...(l.address ? { direccion: l.address } : {}),
    viaPublica: l.isPublicRoad,
    decorados: l.sets.map((s) => ({ id: s.id, nombre: s.name })),
    ...(l.latitude !== undefined && l.longitude !== undefined
      ? { punto: { latitude: l.latitude, longitude: l.longitude } }
      : {}),
  }));
  return (
    <div className="flex flex-col gap-4">
      <p className="text-[13.5px] text-muted-foreground">
        Las localizaciones salen de los encabezados del guion, agrupadas por sitio. Pon el sitio real con su dirección
        para verlo en el mapa y marca si está en la vía pública. Si dos decorados se ruedan en el mismo sitio, elige ese
        sitio en el decorado: se suman sus escenas y se recalculan los días y el plan.
      </p>
      <ListaLocalizaciones
        consultas={consultas}
        // Las acciones llevan el proyecto ya puesto; cada una vuelve a comprobar la sesión (ver acciones.ts)
        editables={{
          lugares,
          acciones: { guardar: guardarLugar.bind(null, guardado.id), mover: moverDecorado.bind(null, guardado.id) },
        }}
      />
    </div>
  );
}
