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

/** Menú del espacio de un proyecto: columna en el ordenador, carril deslizable en el móvil. */
export function NavegacionProyecto({ base }: { base: string }) {
  const ruta = usePathname();
  return (
    <nav aria-label="Secciones del proyecto" className="lg:sticky lg:top-24">
      <ul className="carril flex w-full gap-1 lg:flex-col lg:rounded-[20px] lg:p-2">
        {SECCIONES.map(({ ruta: r, texto, Icono }) => {
          const href = base + r;
          const activa = ruta === href;
          return (
            <li key={r} className="shrink-0">
              <Link
                href={href}
                aria-current={activa ? "page" : undefined}
                className={`flex h-10 items-center gap-2.5 rounded-full px-3.5 text-[14px] font-medium transition-colors lg:rounded-[13px] ${
                  activa
                    ? "boton-marca font-semibold"
                    : "text-[color-mix(in_oklab,var(--foreground)_76%,transparent)] hover:bg-[var(--vidrio-hover)] hover:text-foreground"
                }`}
              >
                <Icono aria-hidden className="size-[18px] shrink-0" />
                {texto}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
