"use client";

import {
  CalendarRange,
  ClipboardList,
  Euro,
  FileText,
  Images,
  LayoutDashboard,
  ListChecks,
  MapPin,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const SECCIONES = [
  { ruta: "", texto: "Resumen", Icono: LayoutDashboard },
  { ruta: "/guion", texto: "Guion", Icono: FileText },
  { ruta: "/desglose", texto: "Desglose", Icono: ListChecks },
  { ruta: "/plan", texto: "Plan de rodaje", Icono: CalendarRange },
  { ruta: "/localizaciones", texto: "Localizaciones", Icono: MapPin },
  { ruta: "/equipo", texto: "Reparto y equipo", Icono: Users },
  { ruta: "/presupuesto", texto: "Presupuesto", Icono: Euro },
  { ruta: "/hojas", texto: "Hojas de rodaje", Icono: ClipboardList },
  { ruta: "/storyboard", texto: "Storyboard", Icono: Images },
] as const;

export type Seccion = (typeof SECCIONES)[number]["ruta"];

/**
 * Menú del espacio de un proyecto: columna en el ordenador, carril deslizable en el móvil.
 * `secciones` deja solo algunas (un proyecto guardado aún no tiene equipo, presupuesto ni storyboard).
 */
export function NavegacionProyecto({ base, secciones }: { base: string; secciones?: readonly Seccion[] }) {
  const ruta = usePathname();
  const visibles = secciones ? SECCIONES.filter((s) => secciones.includes(s.ruta)) : SECCIONES;
  return (
    <nav aria-label="Secciones del proyecto" className="lg:sticky lg:top-20">
      <ul className="carril flex w-full lg:flex-col lg:border-b-0 lg:border-l lg:border-border">
        {visibles.map(({ ruta: r, texto, Icono }, i) => {
          const href = base + r;
          const activa = ruta === href;
          return (
            <li key={r} className="shrink-0">
              <Link
                href={href}
                aria-current={activa ? "page" : undefined}
                className={`group flex h-10 items-center gap-3 px-3.5 transition-colors lg:-ml-px lg:border-l-2 ${
                  activa
                    ? "border-[var(--rec)] text-foreground shadow-[inset_0_-2px_0_var(--rec)] lg:shadow-none"
                    : "border-transparent text-muted-foreground hover:border-foreground hover:text-foreground"
                }`}
              >
                <span className={`font-mono text-[11px] ${activa ? "text-[var(--rec)]" : ""}`}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <Icono aria-hidden className="size-4 shrink-0 lg:hidden" />
                <span className="titular text-[15px] font-semibold">{texto}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
