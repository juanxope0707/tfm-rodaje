import type { Metadata } from "next";
import { Suspense } from "react";
import { FormularioAcceso } from "./formulario-acceso";

export const metadata: Metadata = { title: "Entrar" };

export default function Entrar() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 pt-6 md:pt-12">
      <div className="aparecer flex flex-col gap-2 text-center">
        <h1 className="titular text-[1.75rem]">Tus proyectos te esperan</h1>
        <p className="text-muted-foreground">
          Entra para subir tus guiones. Cada proyecto es solo tuyo: nadie más puede verlo.
        </p>
      </div>
      <div className="aparecer vidrio p-5 md:p-6" style={{ "--retraso": "80ms" } as React.CSSProperties}>
        {/* Lee ?siguiente= de la dirección: va dentro de Suspense (cacheComponents) */}
        <Suspense fallback={<div className="h-[300px]" />}>
          <FormularioAcceso />
        </Suspense>
      </div>
    </div>
  );
}
