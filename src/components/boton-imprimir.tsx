"use client";

import { Printer } from "lucide-react";

export function BotonImprimir() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="boton-marca inline-flex h-10 items-center gap-1.5 rounded-none px-4 text-[14px] font-semibold print:hidden"
    >
      <Printer aria-hidden className="size-4" /> Imprimir o PDF
    </button>
  );
}
