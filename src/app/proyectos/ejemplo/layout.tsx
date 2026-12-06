import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { NavegacionProyecto } from "@/components/proyecto/navegacion";
import { DEMO } from "@/content/demo";
import { JORNADAS } from "@/content/ejemplo-produccion";

const DIA_Y_MES = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", timeZone: "UTC" });
const fecha = (iso: string) => DIA_Y_MES.format(new Date(`${iso}T12:00:00Z`));
const RODAJE = `Rodaje del ${fecha(JORNADAS[0].fecha)} al ${fecha(JORNADAS[JORNADAS.length - 1].fecha)} de ${JORNADAS[0].fecha.slice(0, 4)}`;

/** Espacio del proyecto de ejemplo: menú de secciones a la izquierda y la sección a la derecha. */
export default function EspacioEjemplo({ children }: LayoutProps<"/proyectos/ejemplo">) {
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
          <p className="titular text-[1.5rem] leading-tight md:text-[1.75rem]">{DEMO.title}</p>
          <p className="text-[13.5px] text-muted-foreground">
            Cortometraje · {DEMO.author} · {RODAJE}
          </p>
        </div>
        <span className="rounded-full border border-border px-3 py-1 text-[12.5px] font-semibold text-muted-foreground">
          Proyecto de ejemplo
        </span>
      </div>
      <div className="grid gap-5 lg:grid-cols-[232px_minmax(0,1fr)]">
        <NavegacionProyecto base="/proyectos/ejemplo" />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
