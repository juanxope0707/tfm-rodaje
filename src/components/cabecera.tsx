import Link from "next/link";
import { Suspense } from "react";
import { EstadoSesion } from "./estado-sesion";
import { Marca } from "./marca";
import { SelectorTema } from "./selector-tema";

export const REPOSITORIO = "https://github.com/juanxope0707/tfm-rodaje";

export function Cabecera() {
  return (
    <header className="sticky top-3 z-50 mx-auto w-full max-w-6xl px-3 md:px-6">
      <div className="vidrio flex items-center justify-between gap-3 py-2 pl-2.5 pr-2">
        <Marca />
        <nav aria-label="Principal" className="flex items-center gap-1.5 text-[14px] font-medium">
          <Link
            href="/"
            className="rounded-full px-3 py-2 text-muted-foreground transition-colors hover:text-foreground"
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
