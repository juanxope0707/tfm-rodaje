import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { NavegacionProyecto } from "@/components/proyecto/navegacion";
import { PizarraProyecto } from "@/components/proyecto/pizarra";
import { EJEMPLOS, rutaEjemplo } from "@/content/ejemplos";
import type { Jornada } from "@/content/ejemplos/tipos";
import { ejemploDe } from "./ejemplo";

// Ejemplo estático: la validación de navegación instantánea no aplica (ADR-024).
export const instant = false;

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
      <PizarraProyecto
        titulo={proyecto.analisis.title}
        estado="Proyecto de ejemplo"
        casillas={[
          { nombre: "Formato", valor: proyecto.formato },
          { nombre: "Dirección", valor: proyecto.analisis.author ?? "" },
          { nombre: "Rodaje", valor: rodaje(proyecto.jornadas).replace("Rodaje del ", "Del ") },
        ]}
      />
      <div className="grid gap-5 lg:grid-cols-[232px_minmax(0,1fr)]">
        <NavegacionProyecto base={rutaEjemplo(proyecto.slug)} />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
