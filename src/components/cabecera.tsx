import Link from "next/link";
import { Suspense } from "react";
import { EstadoSesion } from "./estado-sesion";
import { Marca } from "./marca";
import { SelectorTema } from "./selector-tema";

export const REPOSITORIO = "https://github.com/juanxope0707/tfm-rodaje";

/** Cabecera de claqueta: las franjas arriba y una barra plana con una línea debajo (ADR-013). */
export function Cabecera() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur-[2px]">
      <div aria-hidden className="franjas h-1.5 w-full opacity-90" />
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-2.5 md:px-6">
        <Marca />
        <nav aria-label="Principal" className="flex items-center gap-2">
          <Link
            href="/"
            className="etiqueta px-3 py-2 transition-colors hover:text-foreground"
          >
            Proyectos
          </Link>
          <SelectorTema />
          <Suspense fallback={<span className="size-10" />}>
            <EstadoSesion />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
