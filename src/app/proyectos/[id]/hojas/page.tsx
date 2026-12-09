import { ArrowRight, ClipboardList } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando } from "../cargando";
import { proyectoDe, rutaProyecto } from "../espacio";

export const metadata = { title: "Hojas de rodaje" };

export default function Hojas({ params }: PageProps<"/proyectos/[id]/hojas">) {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido params={params} />
    </Suspense>
  );
}

/**
 * Una hoja de rodaje necesita fecha, hora de citación y quién va (RF-09, RF-11). Un proyecto que
 * aún no tiene nada de eso no enseña una hoja inventada: explica qué falta.
 */
async function Contenido({ params }: { params: PageProps<"/proyectos/[id]/hojas">["params"] }) {
  const { guardado, consultas } = await proyectoDe(params);
  const jornadas = consultas.proyecto.analisis.schedule.length;
  return (
    <div className="aparecer vidrio flex flex-col items-start gap-3 p-6">
      <ClipboardList aria-hidden className="size-7 text-muted-foreground" />
      <h2 className="titular text-[1.2rem]">Todavía no hay hojas de rodaje</h2>
      <p className="max-w-[62ch] text-[14px] text-muted-foreground">
        Cada hoja sale de una jornada con su fecha, su hora de citación y las personas que van. El plan propone{" "}
        {jornadas === 1 ? "una jornada" : `${jornadas} jornadas`}, pero aún no tienen fecha ni hay reparto ni equipo, así
        que no hay nada que repartir. Cuando lo tengan, aquí estará la hoja de cada jornada y la de cada persona, lista
        para compartir con un enlace.
      </p>
      <Link
        href={`${rutaProyecto(guardado.id)}/plan`}
        className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-[var(--marca)]"
      >
        Ver el plan propuesto <ArrowRight aria-hidden className="size-3.5" />
      </Link>
    </div>
  );
}
