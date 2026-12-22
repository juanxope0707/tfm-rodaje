import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { paginas } from "@/components/chips";
import { fechasDeRodaje } from "@/components/proyecto/datos-ejemplo";
import { NavegacionProyecto } from "@/components/proyecto/navegacion";
import { PizarraProyecto } from "@/components/proyecto/pizarra";
import { proyectoDe, rutaProyecto, SECCIONES_GUARDADO } from "./espacio";

/**
 * Espacio de un proyecto guardado (ADR-014): la misma pizarra y el mismo menú que los ejemplos,
 * con las secciones que ya tienen datos. Todo depende de la sesión, así que va dentro de Suspense.
 */
export default function EspacioProyecto({ children, params }: LayoutProps<"/proyectos/[id]">) {
  return (
    <div className="flex flex-col gap-5">
      <Link href="/" className="etiqueta inline-flex w-fit items-center gap-1.5 hover:text-foreground">
        <ArrowLeft aria-hidden className="size-3.5" />
        Proyectos
      </Link>
      <Suspense fallback={<div aria-hidden className="superficie h-[150px] animate-pulse opacity-60" />}>
        <Pizarra params={params} />
      </Suspense>
      <div className="grid gap-5 lg:grid-cols-[232px_minmax(0,1fr)]">
        <Suspense fallback={<div aria-hidden className="h-10 lg:h-60" />}>
          <Menu params={params} />
        </Suspense>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

type Params = LayoutProps<"/proyectos/[id]">["params"];

async function Pizarra({ params }: { params: Params }) {
  const { consultas, plan } = await proyectoDe(params);
  const { analisis } = consultas.proyecto;
  const fechas = plan.days.flatMap((d) => (d.date ? [d.date] : []));
  return (
    <PizarraProyecto
      titulo={analisis.title}
      estado="Proyecto"
      casillas={[
        { nombre: "Guion", valor: `${analisis.scenes.length} escenas · ${paginas(analisis.totalEighths)}` },
        { nombre: "Autoría", valor: analisis.author ?? "Sin indicar en la portada" },
        { nombre: "Rodaje", valor: fechasDeRodaje(fechas) ?? "Sin fechas todavía" },
      ]}
    />
  );
}

async function Menu({ params }: { params: Params }) {
  const { id } = await params;
  return <NavegacionProyecto base={rutaProyecto(id)} secciones={SECCIONES_GUARDADO} />;
}
