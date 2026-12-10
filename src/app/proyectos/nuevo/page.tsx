import type { Metadata } from "next";
import { FormularioNuevo } from "./formulario-nuevo";

export const metadata: Metadata = { title: "Nuevo proyecto" };

export default function NuevoProyecto() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <header className="aparecer flex flex-col gap-1.5">
        <h1 className="titular text-[1.75rem]">Nuevo proyecto</h1>
        <p className="text-muted-foreground">
          Sube el guion y se desglosa al momento: escenas, localizaciones, personajes y una propuesta de plan de
          rodaje. Las necesidades por departamento llegarán con la IA.
        </p>
      </header>
      <div className="aparecer vidrio p-5 md:p-6" style={{ "--retraso": "60ms" } as React.CSSProperties}>
        <FormularioNuevo />
      </div>
      <p className="text-[13px] text-muted-foreground">
        Vale el PDF que exporta cualquier programa de guion (Final Draft, Fade In, WriterDuet, Highland). Un PDF
        escaneado no se puede leer: es una imagen de cada página. Fountain es texto plano y también vale escribirlo a
        mano.
      </p>
    </div>
  );
}
