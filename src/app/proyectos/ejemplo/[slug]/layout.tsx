import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { fechasDeRodaje } from "@/components/proyecto/datos-ejemplo";
import { NavegacionProyecto } from "@/components/proyecto/navegacion";
import { PizarraProyecto } from "@/components/proyecto/pizarra";
import { EJEMPLOS, rutaEjemplo } from "@/content/ejemplos";
import { ejemploDe } from "./ejemplo";

// Ejemplo estático: la validación de navegación instantánea no aplica (ADR-024).
export const instant = false;

/** Los ejemplos se construyen enteros al compilar: no hay más que los de `src/content/ejemplos`. */
export function generateStaticParams() {
  return EJEMPLOS.map((e) => ({ slug: e.slug }));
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
          { nombre: "Rodaje", valor: fechasDeRodaje(proyecto.jornadas.map((j) => j.fecha)) ?? "" },
        ]}
      />
      <div className="grid gap-5 lg:grid-cols-[232px_minmax(0,1fr)]">
        <NavegacionProyecto base={rutaEjemplo(proyecto.slug)} />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
