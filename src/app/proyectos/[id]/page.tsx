import { notFound } from "next/navigation";
import { Suspense } from "react";
import { analysisOf } from "@/application/proyectos";
import { FichaProyecto, VolverAProyectos } from "@/components/ficha-proyecto";
import { RepositorioProyectosSupabase } from "@/infrastructure/supabase/repositorio-proyectos";

export default function Proyecto({ params }: PageProps<"/proyectos/[id]">) {
  return (
    <div className="flex flex-col gap-6">
      <VolverAProyectos />
      {/* params y los datos del usuario se leen en cada petición: dentro de Suspense */}
      <Suspense fallback={<Cargando />}>
        <Contenido params={params} />
      </Suspense>
    </div>
  );
}

function Cargando() {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      <div className="h-9 w-64 animate-pulse rounded-full bg-[var(--vidrio-fondo)]" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="superficie h-20 animate-pulse opacity-60" />
        ))}
      </div>
    </div>
  );
}

async function Contenido({ params }: { params: PageProps<"/proyectos/[id]">["params"] }) {
  const { id } = await params;
  const proyecto = await new RepositorioProyectosSupabase().get(id);
  if (!proyecto) notFound();
  return <FichaProyecto analisis={analysisOf(proyecto)} />;
}
