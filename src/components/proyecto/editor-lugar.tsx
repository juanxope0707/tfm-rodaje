"use client";

import { MapPin, Pencil, X } from "lucide-react";
import { useActionState, useState, useTransition } from "react";

/** Un sitio real guardado, con lo que hace falta para editarlo en la pantalla. */
export interface LugarEditable {
  id: string;
  nombre: string;
  direccion?: string;
  viaPublica: boolean;
  decorados: { id: string; nombre: string }[];
}

export type EstadoLugar = { error?: string; aviso?: string; ok?: number };

/** Acciones de servidor de las localizaciones de un proyecto guardado. Las pasa la página. */
export interface AccionesLocalizaciones {
  guardar: (anterior: EstadoLugar, formData: FormData) => Promise<EstadoLugar>;
  mover: (setId: string, destino: string) => Promise<boolean>;
}

/** RF-09: nombre del sitio real, dirección (se sitúa en el mapa) y si está en la vía pública. */
export function FormularioLugar({ lugar, guardar }: { lugar: LugarEditable; guardar: AccionesLocalizaciones["guardar"] }) {
  const [abierto, setAbierto] = useState(false);
  const [estado, accion, pendiente] = useActionState(async (anterior: EstadoLugar, datos: FormData) => {
    const r = await guardar(anterior, datos);
    if (!r.error && !r.aviso) setAbierto(false);
    return r;
  }, {});

  const mensajes = (
    <>
      {estado.error && (
        <p role="alert" className="text-[13px] text-[var(--rec)]">
          {estado.error}
        </p>
      )}
      {estado.aviso && (
        <p role="status" className="text-[13px] text-amber-700 dark:text-amber-300">
          {estado.aviso}
        </p>
      )}
    </>
  );

  if (!abierto) {
    return (
      <div className="flex flex-col gap-1">
        <button
          type="button"
          onClick={() => setAbierto(true)}
          className="inline-flex items-center gap-1.5 self-start text-[12.5px] font-semibold text-muted-foreground hover:text-foreground"
        >
          {lugar.direccion ? <Pencil aria-hidden className="size-3.5" /> : <MapPin aria-hidden className="size-3.5" />}
          {lugar.direccion ? "Cambiar el sitio real" : "Poner el sitio real y su dirección"}
        </button>
        {mensajes}
      </div>
    );
  }

  const id = `lugar-${lugar.id}`;
  return (
    <form action={accion} className="flex flex-col gap-2 border-t border-border pt-3">
      <input type="hidden" name="lugar" value={lugar.id} />
      <label htmlFor={`${id}-nombre`} className="flex flex-col gap-1">
        <span className="etiqueta">Nombre del sitio</span>
        <input
          id={`${id}-nombre`}
          name="nombre"
          required
          maxLength={200}
          defaultValue={lugar.nombre}
          autoFocus
          className="h-9 border border-border bg-background px-2 text-[13.5px]"
        />
      </label>
      <label htmlFor={`${id}-direccion`} className="flex flex-col gap-1">
        <span className="etiqueta">Dirección</span>
        <input
          id={`${id}-direccion`}
          name="direccion"
          maxLength={500}
          defaultValue={lugar.direccion ?? ""}
          placeholder="Calle, número y ciudad"
          autoComplete="off"
          className="h-9 border border-border bg-background px-2 text-[13.5px]"
        />
      </label>
      <label className="flex items-start gap-2 text-[13.5px]">
        <input type="checkbox" name="via-publica" defaultChecked={lugar.viaPublica} className="mt-1 size-4 accent-[var(--rec)]" />
        <span>Está en la vía pública (calle, plaza, playa, parque…)</span>
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={pendiente} className="boton-marca h-9 px-3 text-[13px] font-semibold disabled:opacity-60">
          {pendiente ? "Guardando…" : "Guardar"}
        </button>
        <button
          type="button"
          onClick={() => setAbierto(false)}
          aria-label="Cerrar"
          className="grid size-9 place-items-center border border-border text-muted-foreground hover:text-foreground"
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
      <p className="text-[12px] text-muted-foreground">
        La dirección se busca en OpenStreetMap para situarla en el mapa.
      </p>
      {mensajes}
    </form>
  );
}

/**
 * RF-05: en qué sitio real se rueda cada decorado. Elegir otro sitio junta sus escenas con las de allí y
 * recalcula los días; "Un sitio propio" lo separa. Un selector por decorado, sin arrastrar.
 */
export function SelectorSitio({
  decorado,
  actual,
  lugares,
  mover,
}: {
  decorado: { id: string; nombre: string };
  actual: string;
  lugares: LugarEditable[];
  mover: AccionesLocalizaciones["mover"];
}) {
  const [pendiente, startTransition] = useTransition();
  const [error, setError] = useState(false);
  const id = `sitio-${decorado.id}`;
  return (
    <li className="flex flex-wrap items-center gap-2 text-[12.5px]">
      <span className="rounded-none bg-[var(--vidrio-fondo)] px-2 py-1 font-medium">{decorado.nombre}</span>
      <label htmlFor={id} className="sr-only">
        Sitio real donde se rueda {decorado.nombre}
      </label>
      <select
        id={id}
        value={actual}
        disabled={pendiente}
        onChange={(e) => {
          const destino = e.target.value;
          setError(false);
          startTransition(async () => {
            if (!(await mover(decorado.id, destino))) setError(true);
          });
        }}
        className="h-8 max-w-56 border border-border bg-background px-1.5 text-[12.5px] disabled:opacity-60"
      >
        {lugares.map((l) => (
          <option key={l.id} value={l.id}>
            {l.id === actual ? `Aquí: ${l.nombre}` : `Rodar en ${l.nombre}`}
          </option>
        ))}
        <option value="nuevo">Un sitio propio</option>
      </select>
      {pendiente && <span className="text-muted-foreground">Recalculando…</span>}
      {error && (
        <span role="alert" className="text-[var(--rec)]">
          No se ha podido mover.
        </span>
      )}
    </li>
  );
}
