"use client";

import { AlertTriangle, Check, GripVertical, Info, Moon, Plus, RotateCcw, Save, Sun, Trash2 } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import type { PlanInput, SavePlanResult } from "@/application/plan";
import { paginas } from "@/components/chips";
import type { ProyectoEjemplo } from "@/content/ejemplos/tipos";
import { planWarnings, warningText, type PlanDay, type PlanWarning, type WarningScene } from "@/domain/plan";
import { colorTira, consultasDe, fechaDe, type Consultas } from "./datos-ejemplo";

type Dia = { clave: number; escenas: string[]; fecha?: string; citacion?: string; fin?: string };

/** Lo que pasa la página de un proyecto guardado para que el plan se guarde (RF-08, RF-09, RF-10). */
export interface PlanGuardable {
  inicial: PlanDay[];
  propuesta: PlanDay[];
  /** Si el plan inicial está guardado o es todavía la propuesta. */
  guardado: boolean;
  escenas: WarningScene[];
  sinDireccion: string[];
  descansoMinimo: number;
  guardar: (plan: PlanInput) => Promise<SavePlanResult>;
}

const DESCANSO_EJEMPLO = 12;

const aDias = (plan: readonly PlanDay[]): Dia[] =>
  plan.map((d, i) => ({
    clave: i + 1,
    escenas: [...d.sceneIds],
    ...(d.date ? { fecha: d.date } : {}),
    ...(d.callTime ? { citacion: d.callTime } : {}),
    ...(d.wrapTime ? { fin: d.wrapTime } : {}),
  }));

const aPlan = (dias: readonly Dia[]): PlanDay[] =>
  dias.map((d) => ({
    sceneIds: d.escenas,
    ...(d.fecha ? { date: d.fecha } : {}),
    ...(d.citacion ? { callTime: d.citacion } : {}),
    ...(d.fin ? { wrapTime: d.fin } : {}),
  }));

/** Plan de un ejemplo: su propuesta con las fechas y citaciones escritas a mano. */
function planEjemplo({ proyecto, escenasDeJornada }: Consultas): PlanDay[] {
  return proyecto.analisis.schedule.map((d) => {
    const datos = proyecto.jornadas.find((j) => j.numero === d.number);
    return {
      sceneIds: [...escenasDeJornada(d.number)],
      ...(datos ? { date: datos.fecha, callTime: datos.citacion } : {}),
    };
  });
}

/** Avisos que no son de RF-10 pero ayudan a ordenar las tiras: luz mezclada y demasiados sitios. */
function avisosDeTiras({ proyecto, escena }: Consultas, ids: string[]): string[] {
  const MAX_SITIOS = proyecto.analisis.options.maxLocationsPerDay;
  const escenas = ids.map(escena);
  const avisos: string[] = [];
  const luces = new Set(escenas.map((e) => (e.timeOfDay === "NOCHE" ? "NOCHE" : "DIA")));
  if (luces.size > 1) avisos.push("Mezcla día y noche: el equipo cambia de horario en la misma jornada");
  const sitios = new Set(escenas.map((e) => e.place));
  if (sitios.size > MAX_SITIOS) avisos.push(`${sitios.size} sitios distintos: demasiados desplazamientos`);
  return avisos;
}

const BOTON =
  "inline-flex h-9 items-center gap-1.5 rounded-none border border-border px-3.5 text-[13px] font-semibold hover:bg-[var(--vidrio-hover)] disabled:opacity-50";
const CAMPO = "h-7 rounded-none border border-white/20 bg-white/10 px-1.5 text-[12.5px] text-[#e2e8f0] [color-scheme:dark]";

/**
 * Plan de rodaje en tiras: se arrastran entre jornadas (o se mueven con el selector) y los avisos se
 * recalculan al momento con el dominio (RF-10). En un proyecto guardado cada jornada lleva fecha, citación
 * y fin, y el plan se guarda entero (RF-08, RF-09); en los ejemplos los cambios se quedan en la pantalla.
 */
export function TableroPlan({ proyecto: espacio, guardable }: { proyecto: ProyectoEjemplo; guardable?: PlanGuardable }) {
  const c = useMemo(() => consultasDe(espacio), [espacio]);
  const { proyecto, escena, numeroReparto, repartoDe } = c;
  const inicial = useMemo(() => guardable?.inicial ?? planEjemplo(c), [guardable, c]);
  const [dias, setDias] = useState<Dia[]>(() => aDias(inicial));
  const [arrastrada, setArrastrada] = useState<string | null>(null);
  const [destino, setDestino] = useState<string | null>(null);
  const [estado, setEstado] = useState<{ error?: string; ok?: boolean }>({});
  const [guardando, empezar] = useTransition();

  const escenasAviso = useMemo<WarningScene[]>(
    () =>
      guardable?.escenas ??
      c.escenas.map((e) => ({
        id: e.id,
        order: e.order,
        eighths: e.eighths,
        timeOfDay: e.timeOfDay,
        location: e.place,
        characters: repartoDe(e.id),
      })),
    [guardable, c, repartoDe],
  );
  const avisos = planWarnings(aPlan(dias), escenasAviso, {
    eighthsPerDay: proyecto.analisis.options.eighthsPerDay,
    minRestHours: guardable?.descansoMinimo ?? DESCANSO_EJEMPLO,
    locationsWithoutAddress: guardable?.sinDireccion ?? [],
  });

  function cambiar(cambio: (actual: Dia[]) => Dia[]) {
    setEstado({});
    setDias(cambio);
  }

  function mover(id: string, aDia: number, antesDe?: string) {
    cambiar((actual) => {
      const sinElla = actual.map((d) => ({ ...d, escenas: d.escenas.filter((e) => e !== id) }));
      return sinElla.map((d) => {
        if (d.clave !== aDia) return d;
        const lista = [...d.escenas];
        const pos = antesDe ? lista.indexOf(antesDe) : -1;
        lista.splice(pos < 0 ? lista.length : pos, 0, id);
        return { ...d, escenas: lista };
      });
    });
  }

  const ponerDato = (clave: number, campo: "fecha" | "citacion" | "fin", valor: string) =>
    cambiar((actual) => actual.map((d) => (d.clave === clave ? { ...d, [campo]: valor || undefined } : d)));

  /** Vuelve a la propuesta y conserva las fechas y horas de cada posición. */
  function volverAPropuesta() {
    const propuesta = guardable?.propuesta ?? planEjemplo(c);
    cambiar((actual) =>
      aDias(propuesta).map((d, i) => ({
        ...d,
        ...(guardable ? { fecha: actual[i]?.fecha, citacion: actual[i]?.citacion, fin: actual[i]?.fin } : {}),
      })),
    );
  }

  function guardar() {
    if (!guardable) return;
    empezar(async () => {
      const r = await guardable.guardar({
        days: aPlan(dias).map((d) => ({ sceneIds: d.sceneIds, date: d.date, callTime: d.callTime, wrapTime: d.wrapTime })),
      });
      setEstado(r.ok ? { ok: true } : { error: r.error });
    });
  }

  const actual = JSON.stringify(aPlan(dias));
  const cambiado = actual !== JSON.stringify(inicial);
  const esPropuesta = actual === JSON.stringify(guardable?.propuesta ?? planEjemplo(c));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="min-w-0 flex-1 text-[13.5px] text-muted-foreground">
          {guardable
            ? "Arrastra las tiras o usa el selector para cambiar de jornada, y pon a cada jornada su fecha, la hora de citación y la de fin. Los avisos se recalculan al momento; guarda el plan para que el desglose y las hojas lo sigan."
            : "Propuesta calculada a partir del guion: primero el día y luego la noche, agrupando por sitio. Arrastra las tiras para cambiarla."}
        </p>
        <Leyenda />
        <div className="flex flex-wrap gap-2">
          {!esPropuesta && (
            <button type="button" onClick={volverAPropuesta} className={BOTON}>
              <RotateCcw aria-hidden className="size-3.5" /> Volver a la propuesta
            </button>
          )}
          <button
            type="button"
            onClick={() => cambiar((d) => [...d, { clave: Math.max(0, ...d.map((x) => x.clave)) + 1, escenas: [] }])}
            className={BOTON}
          >
            <Plus aria-hidden className="size-3.5" /> Jornada
          </button>
          {guardable && (
            <button
              type="button"
              onClick={guardar}
              disabled={guardando || (!cambiado && guardable.guardado)}
              className={`${BOTON} border-[var(--rec)] bg-[var(--rec)] text-white hover:bg-[var(--rec)]/90`}
            >
              <Save aria-hidden className="size-3.5" /> {guardando ? "Guardando..." : "Guardar plan"}
            </button>
          )}
        </div>
      </div>
      {guardable && (
        <p role="status" className="text-[13px]">
          {estado.error ? (
            <span role="alert" className="text-[var(--rec)]">
              {estado.error}
            </span>
          ) : estado.ok && !cambiado ? (
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Check aria-hidden className="size-3.5" /> Plan guardado.
            </span>
          ) : cambiado || !guardable.guardado ? (
            <span className="text-muted-foreground">
              {guardable.guardado ? "Hay cambios sin guardar." : "Es la propuesta calculada: todavía no se ha guardado."}
            </span>
          ) : null}
        </p>
      )}

      {dias.map((dia, indice) => {
        const numero = indice + 1;
        const escenas = dia.escenas.map(escena);
        const octavos = escenas.reduce((t, e) => t + e.eighths, 0);
        const noche = escenas.length > 0 && escenas.every((e) => e.timeOfDay === "NOCHE");
        const propios = avisos.filter((a) => a.day === numero);
        const otros = avisosDeTiras(c, dia.escenas);
        const sitios = [...new Set(escenas.map((e) => e.place))];
        return (
          <section
            key={dia.clave}
            aria-label={`Jornada ${numero}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDestino(`dia-${dia.clave}`);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (arrastrada && destino === `dia-${dia.clave}`) mover(arrastrada, dia.clave);
              setArrastrada(null);
              setDestino(null);
            }}
            className={`aparecer overflow-hidden rounded-none border transition-colors ${
              destino === `dia-${dia.clave}` ? "border-[var(--marca)]" : "border-border"
            }`}
          >
            <header className="flex flex-wrap items-center gap-x-4 gap-y-1.5 bg-[#0b1220] px-4 py-2.5 text-[#e2e8f0]">
              <span className="inline-flex items-center gap-2 titular text-[14px]">
                {noche ? <Moon aria-hidden className="size-4 text-[var(--noche)]" /> : <Sun aria-hidden className="size-4 text-[var(--dia)]" />}
                Jornada {numero}
              </span>
              {guardable ? (
                <span className="flex flex-wrap items-center gap-2 text-[12px] text-slate-300">
                  <label className="inline-flex items-center gap-1.5">
                    Fecha
                    <input
                      type="date"
                      value={dia.fecha ?? ""}
                      onChange={(ev) => ponerDato(dia.clave, "fecha", ev.target.value)}
                      className={CAMPO}
                    />
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    Citación
                    <input
                      type="time"
                      value={dia.citacion ?? ""}
                      onChange={(ev) => ponerDato(dia.clave, "citacion", ev.target.value)}
                      className={CAMPO}
                    />
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    Fin
                    <input
                      type="time"
                      value={dia.fin ?? ""}
                      onChange={(ev) => ponerDato(dia.clave, "fin", ev.target.value)}
                      className={CAMPO}
                    />
                  </label>
                </span>
              ) : (
                <span className="text-[12.5px] first-letter:uppercase text-slate-400">
                  {dia.fecha ? `${fechaDe(dia.fecha)}${dia.citacion ? ` · citación ${dia.citacion}` : ""}` : "Sin fecha"}
                </span>
              )}
              <span className="ml-auto inline-flex items-center gap-3 text-[12.5px] text-slate-300">
                {escenas.length} escenas · {paginas(octavos)} · {sitios.length} {sitios.length === 1 ? "sitio" : "sitios"}
                {escenas.length === 0 && dias.length > 1 && (
                  <button
                    type="button"
                    onClick={() => cambiar((d) => d.filter((x) => x.clave !== dia.clave))}
                    className="inline-flex items-center gap-1 text-slate-300 hover:text-white"
                  >
                    <Trash2 aria-hidden className="size-3.5" /> Quitar
                  </button>
                )}
              </span>
            </header>
            {(propios.length > 0 || otros.length > 0) && (
              <ul className="flex flex-col gap-1 bg-amber-500/12 px-4 py-2">
                {propios.map((a) => (
                  <Aviso key={JSON.stringify(a)} aviso={a} />
                ))}
                {otros.map((a) => (
                  <li key={a} className="flex items-center gap-2 text-[12.5px] font-medium text-amber-700 dark:text-[var(--dia)]">
                    <AlertTriangle aria-hidden className="size-3.5 shrink-0" /> {a}
                  </li>
                ))}
              </ul>
            )}
            <ol className="flex min-h-14 flex-col">
              {escenas.length === 0 && (
                <li className="grid h-14 place-items-center text-[13px] text-muted-foreground">Suelta aquí una tira</li>
              )}
              {escenas.map((e) => (
                <li
                  key={e.id}
                  draggable
                  onDragStart={(ev) => {
                    ev.dataTransfer.effectAllowed = "move";
                    setArrastrada(e.id);
                  }}
                  onDragEnd={() => {
                    setArrastrada(null);
                    setDestino(null);
                  }}
                  onDragOver={(ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    setDestino(e.id);
                  }}
                  onDrop={(ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    if (arrastrada && arrastrada !== e.id) mover(arrastrada, dia.clave, e.id);
                    setArrastrada(null);
                    setDestino(null);
                  }}
                  className={`group grid cursor-grab grid-cols-[20px_34px_44px_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-black/10 px-3 py-2 text-[#0b1a2e] last:border-b-0 active:cursor-grabbing md:grid-cols-[20px_34px_44px_64px_minmax(0,1fr)_78px_96px_118px] ${
                    arrastrada === e.id ? "opacity-40" : ""
                  } ${destino === e.id && arrastrada !== e.id ? "shadow-[inset_0_3px_0_var(--marca)]" : ""}`}
                  style={{ background: colorTira(e.intExt, e.timeOfDay) }}
                >
                  <GripVertical aria-hidden className="size-4 text-black/35" />
                  <span className="titular text-[14px]">{e.order}</span>
                  <span className="text-[12px] font-bold">{e.intExt}</span>
                  <span className="hidden text-[12px] font-bold md:inline">{e.timeOfDay === "NOCHE" ? "NOCHE" : "DÍA"}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-bold uppercase">{e.setName}</span>
                    <span className="block truncate text-[12px] text-black/60">{e.synopsis}</span>
                  </span>
                  <span className="hidden text-right text-[12.5px] font-semibold md:inline">{paginas(e.eighths)}</span>
                  <span className="hidden gap-1 md:flex" aria-label="Reparto">
                    {repartoDe(e.id).map((p) => (
                      <span key={p} title={p} className="grid size-6 place-items-center rounded-none bg-black/80 text-[11px] font-bold text-[#ffffff]">
                        {numeroReparto(p) ?? "·"}
                      </span>
                    ))}
                  </span>
                  <label className="text-[12px]">
                    <span className="sr-only">Mover la escena {e.order} a otra jornada</span>
                    <select
                      value={dia.clave}
                      onChange={(ev) => mover(e.id, Number(ev.target.value))}
                      className="h-7 w-full rounded-none border border-black/15 bg-white/70 px-1.5 text-[12px] font-medium"
                    >
                      {dias.map((d, i) => (
                        <option key={d.clave} value={d.clave}>
                          Jornada {i + 1}
                        </option>
                      ))}
                    </select>
                  </label>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

/** Un aviso del dominio. El de quien viene por una sola escena es informativo. */
function Aviso({ aviso }: { aviso: PlanWarning }) {
  const informativo = aviso.kind === "una-escena";
  const Icono = informativo ? Info : AlertTriangle;
  return (
    <li
      className={`flex items-center gap-2 text-[12.5px] font-medium ${
        informativo ? "text-muted-foreground" : "text-amber-700 dark:text-[var(--dia)]"
      }`}
    >
      <Icono aria-hidden className="size-3.5 shrink-0" /> {warningText(aviso)}
    </li>
  );
}

function Leyenda() {
  const tipos = [
    { texto: "INT día", color: colorTira("INT", "DIA") },
    { texto: "EXT día", color: colorTira("EXT", "DIA") },
    { texto: "INT noche", color: colorTira("INT", "NOCHE") },
    { texto: "EXT noche", color: colorTira("EXT", "NOCHE") },
  ];
  return (
    <ul className="flex flex-wrap gap-2 text-[12px]" aria-label="Colores de las tiras">
      {tipos.map((t) => (
        <li key={t.texto} className="inline-flex items-center gap-1.5">
          <span aria-hidden className="h-3 w-5 rounded-none border border-black/15" style={{ background: t.color }} />
          {t.texto}
        </li>
      ))}
    </ul>
  );
}
