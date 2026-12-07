import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { NavegacionProyecto } from "@/components/proyecto/navegacion";
import { EJEMPLOS, rutaEjemplo } from "@/content/ejemplos";
import type { Jornada } from "@/content/ejemplos/tipos";
import { ejemploDe } from "./ejemplo";

/** Los ejemplos se construyen enteros al compilar: no hay más que los de `src/content/ejemplos`. */
export function generateStaticParams() {
  return EJEMPLOS.map((e) => ({ slug: e.slug }));
}

const DIA_Y_MES = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", timeZone: "UTC" });
const fecha = (iso: string) => DIA_Y_MES.format(new Date(`${iso}T12:00:00Z`));

function rodaje(jornadas: Jornada[]): string {
  const [primera, ultima] = [jornadas[0], jornadas[jornadas.length - 1]];
  return `Rodaje del ${fecha(primera.fecha)} al ${fecha(ultima.fecha)} de ${ultima.fecha.slice(0, 4)}`;
}

/** Espacio de un proyecto de ejemplo: menú de secciones a la izquierda y la sección a la derecha. */
export default async function EspacioEjemplo({ children, params }: LayoutProps<"/proyectos/ejemplo/[slug]">) {
  const { proyecto } = await ejemploDe(params);
  return (
    <div className="flex flex-col gap-5">
      <div className="aparecer flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <Link
            href="/"
            className="inline-flex w-fit items-center gap-1.5 text-[13.5px] text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft aria-hidden className="size-4" />
            Proyectos
          </Link>
          <p className="titular text-[1.5rem] leading-tight md:text-[1.75rem]">{proyecto.analisis.title}</p>
          <p className="text-[13.5px] text-muted-foreground">
            {proyecto.formato} · {proyecto.analisis.author} · {rodaje(proyecto.jornadas)}
          </p>
        </div>
        <span className="rounded-full border border-border px-3 py-1 text-[12.5px] font-semibold text-muted-foreground">
          Proyecto de ejemplo
        </span>
      </div>
      <div className="grid gap-5 lg:grid-cols-[232px_minmax(0,1fr)]">
        <NavegacionProyecto base={rutaEjemplo(proyecto.slug)} />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
