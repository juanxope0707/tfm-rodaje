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
      <Link
        href="/"
        className="etiqueta inline-flex w-fit items-center gap-1.5 hover:text-foreground"
      >
        <ArrowLeft aria-hidden className="size-3.5" />
        Proyectos
      </Link>
      {/* La pizarra de la claqueta: franjas, título y casillas (ADR-013) */}
      <div className="aparecer border border-border bg-[var(--superficie)]">
        <div aria-hidden className="franjas h-3 border-b border-border" />
        <div className="grid sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="flex flex-col gap-1 px-4 py-3 sm:border-r sm:border-border">
            <span className="etiqueta">Prod.</span>
            <p className="titular aberracion glitch text-[2.2rem] leading-[0.95] md:text-[2.8rem]">{proyecto.analisis.title}</p>
          </div>
          <div className="flex items-center gap-2 border-t border-border px-4 py-3 sm:border-t-0">
            <span aria-hidden className="size-2 animate-pulse bg-[var(--rec)] motion-reduce:animate-none" />
            <span className="etiqueta">Proyecto de ejemplo</span>
          </div>
        </div>
        <dl className="grid grid-cols-1 border-t border-border sm:grid-cols-3">
          {[
            { nombre: "Formato", valor: proyecto.formato },
            { nombre: "Dirección", valor: proyecto.analisis.author },
            { nombre: "Rodaje", valor: rodaje(proyecto.jornadas).replace("Rodaje del ", "Del ") },
          ].map((c, i) => (
            <div key={c.nombre} className={`flex flex-col gap-0.5 px-4 py-2.5 ${i > 0 ? "border-t border-border sm:border-l sm:border-t-0" : ""}`}>
              <dt className="etiqueta">{c.nombre}</dt>
              <dd className="text-[14px] font-medium">{c.valor}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="grid gap-5 lg:grid-cols-[232px_minmax(0,1fr)]">
        <NavegacionProyecto base={rutaEjemplo(proyecto.slug)} />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
