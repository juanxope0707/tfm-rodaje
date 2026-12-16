"use client";

import { Check, Copy, ExternalLink, Link2, Link2Off, Plus, Trash2, UserRound } from "lucide-react";
import { useState, useTransition } from "react";
import type { CrewInput, CrewMember, Result } from "@/application/hojas";
import type { LinkState } from "@/domain/call-sheet";

/** Enlace tal como lo ve el organizador: nunca lleva el token, solo su estado. */
export interface EnlaceVista {
  id: string;
  crewMemberId: string;
  expiresAt: string;
  state: LinkState;
}

export interface NecesidadVista {
  id: string;
  escena: number;
  departamento: string;
  texto: string;
  responsable?: string;
}

export interface AccionesHojas {
  anadir: (persona: CrewInput) => Promise<Result<{ id: string }>>;
  quitar: (memberId: string) => Promise<Result>;
  asignar: (needId: string, memberId: string) => Promise<Result>;
  crearEnlace: (memberId: string) => Promise<Result<{ token: string; expiresAt: string }>>;
  revocar: (linkId: string) => Promise<Result>;
}

export interface PanelHojasProps {
  equipo: CrewMember[];
  personajes: string[];
  enlaces: EnlaceVista[];
  necesidades: NecesidadVista[];
  /** El plan está guardado y alguna jornada tiene fecha: sin eso el enlace no sabe cuándo caducar. */
  conFechas: boolean;
  /** Sin la clave secreta del servidor los enlaces se crean, pero la hoja pública no se puede abrir. */
  hojaPublicaDisponible: boolean;
  acciones: AccionesHojas;
}

const BOTON =
  "inline-flex h-9 items-center gap-1.5 rounded-none border border-border px-3 text-[13px] font-semibold hover:bg-[var(--vidrio-hover)] disabled:opacity-50";
const CAMPO = "h-10 rounded-none border border-border bg-[var(--vidrio-fondo)] px-3 text-[14px]";

const fechaCorta = (iso: string) =>
  new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(iso));

const ESTADO: Record<LinkState, string> = { activo: "Activo", caducado: "Caducado", revocado: "Revocado" };

/**
 * Equipo del rodaje y sus hojas (RF-11): quién va, qué personaje hace, quién trae cada cosa y un enlace por
 * persona para abrir su hoja en el móvil sin cuenta. El enlace se enseña una sola vez, al crearlo (ADR-022).
 */
export function PanelHojas({
  equipo,
  personajes,
  enlaces,
  necesidades,
  conFechas,
  hojaPublicaDisponible,
  acciones,
}: PanelHojasProps) {
  const [pendiente, empezar] = useTransition();
  const [error, setError] = useState<string>();
  const [nuevo, setNuevo] = useState<{ memberId: string; url: string }>();
  const [copiado, setCopiado] = useState(false);
  const [form, setForm] = useState({ name: "", role: "", character: "" });

  const libres = personajes.filter((p) => !equipo.some((m) => m.character === p));

  const ejecutar = (accion: () => Promise<Result<object>>, despues?: (r: Result<object>) => void) =>
    empezar(async () => {
      setError(undefined);
      const r = await accion();
      if (!r.ok) setError(r.error);
      despues?.(r);
    });

  const anadir = (e: React.FormEvent) => {
    e.preventDefault();
    ejecutar(
      () => acciones.anadir(form),
      (r) => r.ok && setForm({ name: "", role: "", character: "" }),
    );
  };

  const crear = (memberId: string) =>
    empezar(async () => {
      setError(undefined);
      setCopiado(false);
      const r = await acciones.crearEnlace(memberId);
      if (!r.ok) return setError(r.error);
      setNuevo({ memberId, url: `${window.location.origin}/hoja/${r.token}` });
    });

  const copiar = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
    } catch {
      setError("No se ha podido copiar: selecciona el enlace y cópialo a mano.");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {!conFechas && (
        <p role="note" className="vidrio px-4 py-3 text-[13.5px]">
          Para compartir hojas, pon fecha a las jornadas en el plan y guárdalo: cada enlace caduca una semana después
          de la última jornada.
        </p>
      )}
      {!hojaPublicaDisponible && (
        <p role="note" className="vidrio px-4 py-3 text-[13.5px]">
          Falta la clave secreta del servidor (<code>SUPABASE_SECRET_KEY</code>): los enlaces se crean, pero la hoja
          pública no se abrirá hasta configurarla.
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-none border border-[var(--peligro,#b91c1c)] px-4 py-2.5 text-[13.5px]">
          {error}
        </p>
      )}

      <section aria-labelledby="titulo-equipo" className="vidrio flex flex-col gap-4 p-5">
        <h2 id="titulo-equipo" className="titular text-[1.15rem]">
          Equipo y reparto
        </h2>
        <form onSubmit={anadir} className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
          <label className="flex flex-col gap-1 text-[13px] font-semibold">
            Nombre
            <input
              required
              maxLength={100}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={CAMPO}
            />
          </label>
          <label className="flex flex-col gap-1 text-[13px] font-semibold">
            Puesto
            <input
              required
              maxLength={100}
              placeholder="Sonido, Actriz, Dirección…"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className={CAMPO}
            />
          </label>
          <label className="flex flex-col gap-1 text-[13px] font-semibold">
            Personaje (si actúa)
            <select value={form.character} onChange={(e) => setForm({ ...form, character: e.target.value })} className={CAMPO}>
              <option value="">Equipo técnico</option>
              {libres.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" disabled={pendiente} className="boton-marca inline-flex h-10 items-center gap-1.5 px-4 text-[13.5px] font-semibold">
            <Plus aria-hidden className="size-4" /> Añadir
          </button>
        </form>

        {equipo.length === 0 ? (
          <p className="text-[13.5px] text-muted-foreground">
            Todavía no hay nadie. Apunta a quien va al rodaje: cada persona tendrá su hoja con su citación, sus
            escenas y lo que le toca traer.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {equipo.map((m) => {
              const enlace = enlaces.filter((l) => l.crewMemberId === m.id).at(-1);
              const activo = enlace?.state === "activo" ? enlace : undefined;
              return (
                <li key={m.id} className="flex flex-col gap-2 py-3">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <UserRound aria-hidden className="size-5 text-muted-foreground" />
                    <p className="min-w-[12ch] flex-1 text-[14px]">
                      <span className="font-semibold">{m.name}</span> · {m.role}
                      {m.character && <span className="text-muted-foreground"> ({m.character})</span>}
                    </p>
                    <span className="text-[12.5px] text-muted-foreground">
                      {enlace
                        ? `Enlace ${ESTADO[enlace.state].toLowerCase()}${enlace.state === "activo" ? ` hasta el ${fechaCorta(enlace.expiresAt)}` : ""}`
                        : "Sin enlace"}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" disabled={pendiente || !conFechas} onClick={() => crear(m.id)} className={BOTON}>
                        <Link2 aria-hidden className="size-4" /> {activo ? "Nuevo enlace" : "Crear enlace"}
                      </button>
                      {activo && (
                        <button type="button" disabled={pendiente} onClick={() => ejecutar(() => acciones.revocar(activo.id))} className={BOTON}>
                          <Link2Off aria-hidden className="size-4" /> Revocar
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={pendiente}
                        onClick={() => ejecutar(() => acciones.quitar(m.id))}
                        className={BOTON}
                        aria-label={`Quitar a ${m.name}`}
                      >
                        <Trash2 aria-hidden className="size-4" />
                      </button>
                    </div>
                  </div>
                  {nuevo?.memberId === m.id && (
                    <div role="status" className="flex flex-col gap-2 bg-[var(--vidrio-fondo)] p-3 text-[13px]">
                      <p>
                        Enlace para {m.name.split(" ")[0]}. Cópialo ahora: por seguridad no se vuelve a enseñar (si se
                        pierde, crea otro y el anterior deja de abrir).
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <input readOnly value={nuevo.url} onFocus={(e) => e.currentTarget.select()} className={`${CAMPO} min-w-0 flex-1 font-mono text-[12.5px]`} aria-label="Enlace de la hoja" />
                        <button type="button" onClick={() => copiar(nuevo.url)} className={BOTON}>
                          {copiado ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
                          {copiado ? "Copiado" : "Copiar"}
                        </button>
                        <a href={nuevo.url} target="_blank" rel="noreferrer" className={BOTON}>
                          <ExternalLink aria-hidden className="size-4" /> Abrir
                        </a>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="titulo-quien" className="vidrio flex flex-col gap-3 p-5">
        <h2 id="titulo-quien" className="titular text-[1.15rem]">
          Quién trae qué
        </h2>
        {necesidades.length === 0 ? (
          <p className="text-[13.5px] text-muted-foreground">
            No hay necesidades guardadas. Se añaden en el desglose y aquí se reparten entre el equipo.
          </p>
        ) : equipo.length === 0 ? (
          <p className="text-[13.5px] text-muted-foreground">
            Hay {necesidades.length === 1 ? "una necesidad" : `${necesidades.length} necesidades`} por repartir: apunta
            antes al equipo.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {necesidades.map((n) => (
              <li key={n.id} className="flex flex-wrap items-center gap-3 py-2 text-[13.5px]">
                <span className="w-14 font-semibold">Esc. {n.escena}</span>
                <span className="min-w-[16ch] flex-1">
                  {n.texto} <span className="text-muted-foreground">· {n.departamento}</span>
                </span>
                <select
                  aria-label={`Responsable de ${n.texto}`}
                  value={n.responsable ?? ""}
                  disabled={pendiente}
                  onChange={(e) => ejecutar(() => acciones.asignar(n.id, e.target.value))}
                  className="h-9 rounded-none border border-border bg-[var(--vidrio-fondo)] px-2 text-[13px]"
                >
                  <option value="">Sin asignar</option>
                  {equipo.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
