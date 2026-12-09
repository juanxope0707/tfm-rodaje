"use client";

import { AlertTriangle, GripVertical, Moon, Plus, RotateCcw, Sun } from "lucide-react";
import { useMemo, useState } from "react";
import { paginas } from "@/components/chips";
import type { ProyectoEjemplo } from "@/content/ejemplos/tipos";
import { colorTira, consultasDe, fechaDe, type Consultas } from "./datos-ejemplo";

type Dia = { clave: number; escenas: string[] };

const propuesta = ({ proyecto, escenasDeJornada }: Consultas): Dia[] =>
  proyecto.analisis.schedule.map((d) => ({ clave: d.number, escenas: [...escenasDeJornada(d.number)] }));

function avisosDe({ proyecto, escena }: Consultas, ids: string[]): string[] {
  const RITMO = proyecto.analisis.options.eighthsPerDay;
  const MAX_SITIOS = proyecto.analisis.options.maxLocationsPerDay;
  const escenas = ids.map(escena);
  const avisos: string[] = [];
  const octavos = escenas.reduce((t, e) => t + e.eighths, 0);
  if (octavos > RITMO) avisos.push(`Pasa del ritmo previsto (${paginas(RITMO)} por jornada)`);
  const luces = new Set(escenas.map((e) => (e.timeOfDay === "NOCHE" ? "NOCHE" : "DIA")));
  if (luces.size > 1) avisos.push("Mezcla día y noche: el equipo cambia de horario en la misma jornada");
  const sitios = new Set(escenas.map((e) => e.place));
  if (sitios.size > MAX_SITIOS) avisos.push(`${sitios.size} sitios distintos: demasiados desplazamientos`);
  return avisos;
}

/** Plan de rodaje en tiras: se arrastran entre jornadas y los avisos se recalculan al momento. */
export function TableroPlan({ proyecto: espacio }: { proyecto: ProyectoEjemplo }) {
  const c = useMemo(() => consultasDe(espacio), [espacio]);
  const { proyecto, escena, numeroReparto, repartoDe } = c;
  const inicial = () => propuesta(c);
  const [dias, setDias] = useState<Dia[]>(inicial);
  const [arrastrada, setArrastrada] = useState<string | null>(null);
  const [destino, setDestino] = useState<string | null>(null);

  function mover(id: string, aDia: number, antesDe?: string) {
    setDias((actual) => {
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

  const cambiado = JSON.stringify(dias) !== JSON.stringify(inicial());

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="min-w-0 flex-1 text-[13.5px] text-muted-foreground">
          Propuesta calculada a partir del guion: primero el día y luego la noche, agrupando por sitio. Arrastra las
          tiras para cambiarla.
        </p>
        <Leyenda />
        <div className="flex gap-2">
          {cambiado && (
            <button
              type="button"
              onClick={() => setDias(inicial())}
              className="inline-flex h-9 items-center gap-1.5 rounded-none border border-border px-3.5 text-[13px] font-semibold hover:bg-[var(--vidrio-hover)]"
            >
              <RotateCcw aria-hidden className="size-3.5" /> Volver a la propuesta
            </button>
          )}
          <button
            type="button"
            onClick={() => setDias((d) => [...d, { clave: Math.max(...d.map((x) => x.clave)) + 1, escenas: [] }])}
            className="inline-flex h-9 items-center gap-1.5 rounded-none border border-border px-3.5 text-[13px] font-semibold hover:bg-[var(--vidrio-hover)]"
          >
            <Plus aria-hidden className="size-3.5" /> Jornada
          </button>
        </div>
      </div>

      {dias.map((dia, indice) => {
        const numero = indice + 1;
        const escenas = dia.escenas.map(escena);
        const octavos = escenas.reduce((t, e) => t + e.eighths, 0);
        const noche = escenas.length > 0 && escenas.every((e) => e.timeOfDay === "NOCHE");
        const datos = proyecto.jornadas.find((j) => j.numero === numero);
        const avisos = avisosDe(c, dia.escenas);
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
            <header className="flex flex-wrap items-center gap-x-4 gap-y-1 bg-[#0b1220] px-4 py-2.5 text-[#e2e8f0]">
              <span className="inline-flex items-center gap-2 titular text-[14px]">
                {noche ? <Moon aria-hidden className="size-4 text-[var(--noche)]" /> : <Sun aria-hidden className="size-4 text-[var(--dia)]" />}
                Jornada {numero}
              </span>
              <span className="text-[12.5px] first-letter:uppercase text-slate-400">{datos ? fechaDe(datos.fecha) : "Sin fecha"}</span>
              <span className="ml-auto text-[12.5px] text-slate-300">
                {escenas.length} escenas · {paginas(octavos)} · {sitios.length} {sitios.length === 1 ? "sitio" : "sitios"}
              </span>
            </header>
            {avisos.length > 0 && (
              <ul className="flex flex-col gap-1 bg-amber-500/12 px-4 py-2">
                {avisos.map((a) => (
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
                    {repartoDe(e.id).map((c) => (
                      <span key={c} title={c} className="grid size-6 place-items-center rounded-none bg-black/80 text-[11px] font-bold text-[#ffffff]">
                        {numeroReparto(c) ?? "·"}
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
