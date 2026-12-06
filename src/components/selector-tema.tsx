"use client";

import { Moon, Sun } from "lucide-react";
import { useLayoutEffect } from "react";

function temaGuardadoEsOscuro(): boolean {
  const guardado = localStorage.getItem("tema");
  return guardado ? guardado === "oscuro" : matchMedia("(prefers-color-scheme: dark)").matches;
}

/**
 * Cambia entre claro y oscuro. No guarda estado de React: el icono lo decide la clase "dark"
 * con CSS, así el servidor y el navegador pintan lo mismo y no hay desajuste al hidratar.
 */
export function SelectorTema() {
  // En desarrollo, el modo estricto de React rehace <html> y borra la clase que puso el script
  // del layout. Se vuelve a aplicar antes de pintar. En producción no cambia nada.
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", temaGuardadoEsOscuro());
  }, []);

  function cambiar() {
    const oscuro = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", oscuro);
    localStorage.setItem("tema", oscuro ? "oscuro" : "claro");
  }

  return (
    <button
      type="button"
      onClick={cambiar}
      aria-label="Cambiar entre modo claro y oscuro"
      title="Modo claro u oscuro"
      className="pildora-vidrio grid size-10 shrink-0 place-items-center rounded-full"
    >
      <Moon aria-hidden className="size-[18px] dark:hidden" />
      <Sun aria-hidden className="hidden size-[18px] dark:block" />
    </button>
  );
}
