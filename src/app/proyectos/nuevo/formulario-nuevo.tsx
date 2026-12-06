"use client";

import { FileText, LoaderCircle, Upload, X } from "lucide-react";
import { useActionState, useId, useRef, useState } from "react";
import { crearProyecto, type EstadoNuevo } from "./acciones";

const CAMPO =
  "w-full rounded-[12px] border border-border bg-[var(--vidrio-fondo)] px-3.5 text-[15px] outline-none transition focus:border-[var(--marca)] focus:ring-2 focus:ring-[var(--marca)]/25";

export function FormularioNuevo() {
  const [estado, accion, pendiente] = useActionState<EstadoNuevo, FormData>(crearProyecto, {});
  const [archivo, setArchivo] = useState<string | null>(null);
  const [arrastrando, setArrastrando] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);
  const id = useId();

  function quitar() {
    if (entrada.current) entrada.current.value = "";
    setArchivo(null);
  }

  return (
    <form action={accion} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-titulo`} className="text-[13.5px] font-semibold">
          Título <span className="font-normal text-muted-foreground">(si no, el de la portada del guion)</span>
        </label>
        <input id={`${id}-titulo`} name="titulo" maxLength={200} className={`${CAMPO} h-11`} />
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[13.5px] font-semibold">Guion</span>
        <label
          htmlFor={`${id}-archivo`}
          onDragOver={(e) => {
            e.preventDefault();
            setArrastrando(true);
          }}
          onDragLeave={() => setArrastrando(false)}
          onDrop={(e) => {
            e.preventDefault();
            setArrastrando(false);
            const f = e.dataTransfer.files[0];
            if (f && entrada.current) {
              const dt = new DataTransfer();
              dt.items.add(f);
              entrada.current.files = dt.files;
              setArchivo(f.name);
            }
          }}
          className={`flex cursor-pointer flex-col items-center gap-2 rounded-[16px] border-2 border-dashed px-4 py-8 text-center transition ${
            arrastrando ? "border-[var(--marca)] bg-[var(--vidrio-hover)]" : "border-border hover:border-[var(--marca)]"
          }`}
        >
          {archivo ? (
            <span className="inline-flex items-center gap-2 font-semibold">
              <FileText aria-hidden className="size-5 text-[var(--marca)]" />
              {archivo}
            </span>
          ) : (
            <>
              <Upload aria-hidden className="size-7 text-[var(--marca)]" />
              <span className="font-semibold">Arrastra el archivo aquí o haz clic para elegirlo</span>
              <span className="text-[13px] text-muted-foreground">Fountain (.fountain o .txt), hasta 1 MB</span>
            </>
          )}
        </label>
        <input
          ref={entrada}
          id={`${id}-archivo`}
          name="archivo"
          type="file"
          accept=".fountain,.spmd,.txt,text/plain"
          className="sr-only"
          onChange={(e) => setArchivo(e.target.files?.[0]?.name ?? null)}
        />
        {archivo && (
          <button
            type="button"
            onClick={quitar}
            className="inline-flex w-fit items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground"
          >
            <X aria-hidden className="size-3.5" />
            Quitar el archivo
          </button>
        )}
      </div>

      {!archivo && (
        <details className="superficie px-4 py-3">
          <summary className="cursor-pointer text-[14px] font-semibold">O pega el texto del guion</summary>
          <textarea
            name="texto"
            rows={10}
            placeholder={"INT. CASA DE ANA - COCINA - NOCHE\n\nAna coge la taza de café. Está fría.\n\nANA\nOtra vez tarde."}
            className={`${CAMPO} mt-3 py-3 font-mono text-[13.5px]`}
          />
        </details>
      )}

      <div aria-live="polite">
        {estado.error && (
          <p role="alert" className="rounded-[12px] bg-red-500/10 px-3.5 py-2.5 text-[13.5px] text-red-700 dark:text-red-300">
            {estado.error}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={pendiente}
        className="boton-marca inline-flex h-11 w-fit items-center gap-2 rounded-full px-6 text-[15px] font-semibold disabled:opacity-70"
      >
        {pendiente && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
        {pendiente ? "Desglosando…" : "Crear proyecto"}
      </button>
    </form>
  );
}
