"use client";

import { Check, ClipboardList, RotateCcw, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { ChipLuz, paginas } from "@/components/chips";
import { DEPARTAMENTOS, type Departamento, type ProyectoEjemplo } from "@/content/ejemplos/tipos";
import { colorTira, consultasDe } from "./datos-ejemplo";
import { useConseguidas } from "./guardado-local";

const ORDEN = Object.keys(DEPARTAMENTOS) as Departamento[];

/** Hojas de desglose por escena, con filtro por departamento. Las casillas se guardan en el navegador. */
export function TableroDesglose({ proyecto: espacio }: { proyecto: ProyectoEjemplo }) {
  const { proyecto, escenas, jornadaDe, numeroReparto, repartoDe } = useMemo(() => consultasDe(espacio), [espacio]);
  const NECESIDADES = proyecto.necesidades;
  const [filtro, setFiltro] = useState<Departamento | null>(null);
  const [soloPendientes, setSoloPendientes] = useState(false);
  const [conseguida, alternar, reiniciar] = useConseguidas(espacio);

  const visibles = NECESIDADES.filter(
    (n) => (!filtro || n.departamento === filtro) && (!soloPendientes || !conseguida(n)),
  );
  const hechas = NECESIDADES.filter(conseguida).length;

  return (
    <div className="flex flex-col gap-4">
      {NECESIDADES.length === 0 ? (
        <SinNecesidades />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar por departamento">
            <button
              type="button"
              onClick={() => setFiltro(null)}
              aria-pressed={filtro === null}
              className={`h-8 rounded-none px-3 text-[13px] font-semibold transition-colors ${
                filtro === null ? "boton-marca" : "border border-border hover:bg-[var(--vidrio-hover)]"
              }`}
            >
              Todos
            </button>
            {ORDEN.filter((d) => d !== "reparto").map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setFiltro(filtro === d ? null : d)}
                aria-pressed={filtro === d}
                className={`inline-flex h-8 items-center gap-1.5 rounded-none border px-3 text-[13px] font-medium transition-colors ${
                  filtro === d ? "border-transparent text-[#ffffff]" : "border-border hover:bg-[var(--vidrio-hover)]"
                }`}
                style={filtro === d ? { background: DEPARTAMENTOS[d].color } : undefined}
              >
                {filtro !== d && <span aria-hidden className="size-2 rounded-none" style={{ background: DEPARTAMENTOS[d].color }} />}
                {DEPARTAMENTOS[d].nombre}
              </button>
            ))}
            <label className="ml-auto inline-flex cursor-pointer items-center gap-2 text-[13px] text-muted-foreground">
              <input
                type="checkbox"
                checked={soloPendientes}
                onChange={(e) => setSoloPendientes(e.target.checked)}
                className="size-4 accent-[var(--marca)]"
              />
              Solo lo que falta
            </label>
          </div>

          <div className="superficie flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
            <span className="titular text-[14px]">
              {hechas} de {NECESIDADES.length} necesidades conseguidas
            </span>
            <span
              role="progressbar"
              aria-label="Necesidades conseguidas"
              aria-valuemin={0}
              aria-valuemax={NECESIDADES.length}
              aria-valuenow={hechas}
              className="h-2 min-w-40 flex-1 overflow-hidden rounded-none bg-[color-mix(in_oklab,var(--foreground)_9%,transparent)]"
            >
              <span className="block h-full rounded-none bg-emerald-500 transition-[width]" style={{ width: `${(hechas / NECESIDADES.length) * 100}%` }} />
            </span>
            <button
              type="button"
              onClick={reiniciar}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted-foreground hover:text-foreground"
            >
              <RotateCcw aria-hidden className="size-3.5" /> Deshacer mis marcas
            </button>
          </div>

        </>
      )}

      <ol className="flex flex-col gap-3">
        {escenas.map((e) => {
          const suyas = visibles.filter((n) => n.escenaId === e.id);
          const mostrarReparto = !filtro || filtro === "reparto";
          if (!suyas.length && filtro) return null;
          const grupos = ORDEN.map((d) => ({ d, items: suyas.filter((n) => n.departamento === d) })).filter(
            (g) => g.items.length,
          );
          return (
            <li key={e.id} className="aparecer superficie overflow-hidden">
              <div
                className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-black/10 px-4 py-2.5 text-[#0b1a2e]"
                style={{ background: colorTira(e.intExt, e.timeOfDay) }}
              >
                <span className="titular grid size-7 place-items-center rounded-none bg-black/10 text-[13px]">{e.order}</span>
                <h2 className="titular min-w-0 flex-1 text-[14px] uppercase">{e.heading}</h2>
                <span className="text-[12.5px] font-semibold">{paginas(e.eighths)}</span>
                <span className="text-[12.5px] font-semibold">Jornada {jornadaDe(e.id)}</span>
              </div>
              <div className="grid gap-x-6 gap-y-4 p-4 md:grid-cols-2 xl:grid-cols-3">
                {mostrarReparto && (
                  <Bloque departamento="reparto">
                    {repartoDe(e.id).length ? (
                      repartoDe(e.id).map((c) => (
                        <li key={c} className="flex items-center gap-2 text-[13.5px]">
                          <span className="grid size-5 place-items-center rounded-none bg-[#e5484d] text-[11px] font-bold text-[#ffffff]">
                            {numeroReparto(c) ?? "·"}
                          </span>
                          {c}
                        </li>
                      ))
                    ) : (
                      <li className="text-[13px] text-muted-foreground">Sin diálogo: ver acción</li>
                    )}
                  </Bloque>
                )}
                {grupos.map(({ d, items }) => (
                  <Bloque key={d} departamento={d}>
                    {items.map((n) => {
                      const tenemos = conseguida(n);
                      return (
                        <li key={n.texto} className="flex items-start gap-2 text-[13.5px]">
                          <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2">
                            <input type="checkbox" checked={tenemos} onChange={() => alternar(n)} className="peer sr-only" />
                            <span
                              aria-hidden
                              className={`mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-none border-2 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--marca)] ${
                                tenemos ? "border-emerald-500 bg-emerald-500 text-[#ffffff]" : "border-[color-mix(in_oklab,var(--foreground)_30%,transparent)]"
                              }`}
                            >
                              {tenemos && <Check className="size-3" strokeWidth={3.5} />}
                            </span>
                            <span className={`min-w-0 flex-1 ${tenemos ? "text-muted-foreground line-through decoration-1" : ""}`}>{n.texto}</span>
                          </label>
                          {n.origen === "ia" && (
                            <span
                              title="Propuesta por la IA: el guion no lo dice, pero la escena lo pide"
                              className="inline-flex shrink-0 items-center gap-1 rounded-none bg-[var(--vidrio-fondo)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--marca)]"
                            >
                              <Sparkles aria-hidden className="size-3" /> IA
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </Bloque>
                ))}
              </div>
              <div className="flex items-center gap-2 border-t border-border px-4 py-2 text-[12.5px] text-muted-foreground">
                <ChipLuz luz={e.timeOfDay} />
                <span className="truncate">{e.synopsis}</span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Bloque({ departamento, children }: { departamento: Departamento; children: React.ReactNode }) {
  const { nombre, color } = DEPARTAMENTOS[departamento];
  return (
    <div className="flex flex-col gap-1.5">
      <p className="flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-wide" style={{ color }}>
        <span aria-hidden className="h-3 w-1 rounded-none" style={{ background: color }} />
        {nombre}
      </p>
      <ul className="flex flex-col gap-1">{children}</ul>
    </div>
  );
}

/** Un proyecto guardado aún sin necesidades: se dice qué falta en lugar de enseñar una lista vacía. */
function SinNecesidades() {
  return (
    <div className="superficie flex items-start gap-3 p-4 text-[13.5px]">
      <ClipboardList aria-hidden className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
      <div className="flex flex-col gap-1">
        <p className="titular text-[14px]">Todavía no hay necesidades</p>
        <p className="text-muted-foreground">
          Abajo está el desglose de cada escena con lo que ya sale del guion: localización, día o noche, páginas y quién
          habla. El attrezzo, el vestuario, los vehículos y lo demás aparecerán aquí cuando la IA lea el guion, y cada
          cosa se podrá marcar como conseguida.
        </p>
      </div>
    </div>
  );
}
